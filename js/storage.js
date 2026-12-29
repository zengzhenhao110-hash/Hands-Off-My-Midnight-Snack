(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Storage = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var STORAGE_KEY = 'night_snack_save_v2';
  var _memoryStore = {};
  var _useMemoryOnly = false;

  function getSafeLocalStorage() {
    if (_useMemoryOnly) return null;
    try {
      var ls = root && root.localStorage;
      if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') {
        _useMemoryOnly = true;
        return null;
      }
      return ls;
    } catch (e) {
      _useMemoryOnly = true;
      return null;
    }
  }

  function isMemoryFallback() {
    getSafeLocalStorage();
    return _useMemoryOnly || !getSafeLocalStorage();
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function defaultData() {
    return {
      unlockedLevel: 1,
      levelStars: {},
      claimedStarChests: {},
      totalCoins: 0,
      totalIngredients: 0,
      summonTickets: 0,
      skinShards: 0,
      endlessBestWave: 0,
      endlessBestTime: 0,
      unlockedFoods: ['food_01', 'food_02', 'food_03', 'food_04'],
      foodLevels: { food_01: 1, food_02: 1, food_03: 1, food_04: 1 },
      doubledRuns: {},
      seenEnemies: ['rat'],
      seenBosses: [],
      codexClaimed: {},
      decor: {
        fridge_magnet: 0,
        tablecloth: 0,
        lamp: 0,
        stove: 0,
        menu_board: 0
      },
      signin: {
        daysClaimed: 0,
        lastClaimDate: ''
      },
      daily: {
        date: todayStr(),
        completed: false,
        retriesUsed: 0,
        bestTime: 0
      },
      achievements: {
        stats: { merges: 0, kills: 0, wins: 0, wokHeis: 0, bossKills: 0, endlessBest: 0 },
        claimed: {},
        equippedTitle: ''
      },
      supplyBox: {
        day: todayStr(),
        used: 0
      },
      offline: {
        lastActiveTs: Date.now()
      },
      speed2xUnlocked: false,
      tutorialDone: { lv1: false, lv2: false, lv3: false },
      settings: { music: true, sfx: true, vibration: true, quality: 'high' },
      adStats: { day: todayStr(), totalCount: 0, dailySlots: {} },
      skins: { golden_burger: false },
      privilege: { adFreeForever: false, adFreeTickets: 0 }
    };
  }

  function readRaw() {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    try {
      if (api && api.getStorageSync) return api.getStorageSync(STORAGE_KEY) || '';
    } catch (e) {}
    try {
      var ls = getSafeLocalStorage();
      if (ls) return ls.getItem(STORAGE_KEY) || '';
    } catch (e2) {
      _useMemoryOnly = true;
    }
    return _memoryStore[STORAGE_KEY] || '';
  }

  function writeRaw(str) {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    try {
      if (api && api.setStorageSync) { api.setStorageSync(STORAGE_KEY, str); return; }
    } catch (e) {}
    try {
      var ls = getSafeLocalStorage();
      if (ls) { ls.setItem(STORAGE_KEY, str); return; }
    } catch (e2) {
      _useMemoryOnly = true;
    }
    _memoryStore[STORAGE_KEY] = str;
  }

  var _data = null;

  function load() {
    var def = defaultData();
    var raw = readRaw();
    if (!raw) {
      _data = def;
      return _data;
    }
    try {
      var p = typeof raw === 'string' ? JSON.parse(raw) : raw;
      _data = Object.assign(def, p);
      _data.levelStars = p.levelStars || {};
      _data.claimedStarChests = p.claimedStarChests || {};
      _data.unlockedFoods = p.unlockedFoods || def.unlockedFoods;
      _data.foodLevels = Object.assign(def.foodLevels, p.foodLevels || {});
      _data.doubledRuns = p.doubledRuns || {};
      _data.seenEnemies = p.seenEnemies || def.seenEnemies;
      _data.seenBosses = p.seenBosses || [];
      _data.codexClaimed = p.codexClaimed || {};
      _data.decor = Object.assign(def.decor, p.decor || {});
      _data.signin = Object.assign(def.signin, p.signin || {});
      _data.daily = Object.assign(def.daily, p.daily || {});
      _data.achievements = Object.assign(def.achievements, p.achievements || {});
      _data.achievements.stats = Object.assign(def.achievements.stats, (p.achievements && p.achievements.stats) || {});
      _data.achievements.claimed = (p.achievements && p.achievements.claimed) || {};
      _data.supplyBox = Object.assign(def.supplyBox, p.supplyBox || {});
      _data.offline = Object.assign(def.offline, p.offline || {});
      _data.tutorialDone = Object.assign(def.tutorialDone, p.tutorialDone || {});
      _data.settings = Object.assign(def.settings, p.settings || {});
      _data.adStats = Object.assign(def.adStats, p.adStats || {});
      _data.adStats.dailySlots = (p.adStats && p.adStats.dailySlots) || {};
      _data.skins = Object.assign(def.skins, p.skins || {});
      _data.privilege = Object.assign(def.privilege, p.privilege || {});
    } catch (e) {
      _data = def;
    }
    var today = todayStr();
    if (_data.daily.date !== today) {
      _data.daily = { date: today, completed: false, retriesUsed: 0, bestTime: 0 };
    }
    if (_data.supplyBox.day !== today) {
      _data.supplyBox = { day: today, used: 0 };
    }
    return _data;
  }

  function get() {
    if (!_data) load();
    return _data;
  }

  function save() {
    if (!_data) load();
    writeRaw(JSON.stringify(_data));
    return _data;
  }

  function reset() {
    _data = defaultData();
    save();
    return _data;
  }

  function getTotalStars() {
    var d = get();
    var sum = 0;
    Object.keys(d.levelStars).forEach(function (k) { sum += d.levelStars[k] || 0; });
    return sum;
  }

  function getGlobalDecorAtkBonus() {
    var d = get();
    var cfg = NS.Config ? NS.Config.DECOR_ITEMS : [];
    var total = 0;
    for (var i = 0; i < cfg.length; i++) {
      if ((d.decor[cfg[i].id] || 0) > 0) {
        total += (cfg[i].bonusPct || 2) / 100;
      }
    }
    return Math.min(0.10, Number(total.toFixed(4)));
  }

  function upgradeDecor(decorId) {
    var d = get();
    var items = NS.Config.DECOR_ITEMS;
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === decorId) { item = items[i]; break; }
    }
    if (!item) return { ok: false, reason: 'NOT_FOUND' };
    if (d.decor[decorId] > 0) return { ok: false, reason: 'ALREADY_OWNED' };
    if (getTotalStars() < item.starCost) return { ok: false, reason: 'NO_STARS' };
    if (d.totalIngredients < item.ingCost) return { ok: false, reason: 'NO_ING' };
    d.totalIngredients -= item.ingCost;
    d.decor[decorId] = 1;
    save();
    return { ok: true, item: item };
  }

  function markEnemySeen(enemyId, isBoss) {
    var d = get();
    var list = isBoss ? d.seenBosses : d.seenEnemies;
    if (list.indexOf(enemyId) === -1) {
      list.push(enemyId);
      save();
    }
  }

  function claimCodexReward(group, id) {
    var d = get();
    var key = group + ':' + id;
    if (d.codexClaimed[key]) return { ok: false };
    var unlocked = group === 'foods' ? d.unlockedFoods.indexOf(id) !== -1 :
      (group === 'enemies' ? d.seenEnemies.indexOf(id) !== -1 : d.seenBosses.indexOf(id) !== -1);
    if (!unlocked) return { ok: false };
    d.codexClaimed[key] = true;
    d.totalCoins += 40;
    save();
    return { ok: true, coins: 40 };
  }

  function claimSignin() {
    var d = get();
    var today = todayStr();
    if (d.signin.lastClaimDate === today) return { ok: false, reason: 'CLAIMED_TODAY' };
    if (d.signin.daysClaimed >= 7) return { ok: false, reason: 'ALL_DONE' };
    var reward = NS.Config.SIGNIN_REWARDS[d.signin.daysClaimed];
    d.signin.daysClaimed += 1;
    d.signin.lastClaimDate = today;
    if (reward.type === 'coins') {
      d.totalCoins += reward.amount;
      if (reward.tickets) d.summonTickets += reward.tickets;
    } else if (reward.type === 'tickets') d.summonTickets += reward.amount;
    else if (reward.type === 'ingredients') d.totalIngredients += reward.amount;
    else if (reward.type === 'shards') d.skinShards += reward.amount;
    else if (reward.type === 'unlock_food' && reward.foodId) {
      if (d.unlockedFoods.indexOf(reward.foodId) === -1) {
        d.unlockedFoods.push(reward.foodId);
        if (!d.foodLevels) d.foodLevels = {};
        d.foodLevels[reward.foodId] = d.foodLevels[reward.foodId] || 1;
      } else {
        d.totalCoins += 200;
      }
    } else if (reward.type === 'skin' && reward.skinId) {
      if (!d.skins) d.skins = {};
      d.skins[reward.skinId] = true;
    }
    save();
    return { ok: true, reward: reward };
  }

  function recordStats(delta) {
    var d = get();
    var st = d.achievements.stats;
    if (delta.merges) st.merges += delta.merges;
    if (delta.kills) st.kills += delta.kills;
    if (delta.wins) st.wins += delta.wins;
    if (delta.wokHeis) st.wokHeis += delta.wokHeis;
    if (delta.bossKills) st.bossKills += delta.bossKills;
    if (delta.endlessBest && delta.endlessBest > st.endlessBest) st.endlessBest = delta.endlessBest;
    save();
  }

  function claimAchievement(achId) {
    var d = get();
    if (d.achievements.claimed[achId]) return { ok: false };
    var list = NS.Config.ACHIEVEMENTS;
    var ach = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === achId) { ach = list[i]; break; }
    }
    if (!ach) return { ok: false };
    if ((d.achievements.stats[ach.stat] || 0) < ach.target) return { ok: false };
    d.achievements.claimed[achId] = true;
    d.totalCoins += ach.rewardCoins;
    d.achievements.equippedTitle = ach.title;
    save();
    return { ok: true, ach: ach };
  }

  function equipTitle(title) {
    var d = get();
    d.achievements.equippedTitle = title;
    save();
  }

  function getOfflineCoins(nowTs) {
    var d = get();
    var diffSec = Math.max(0, ((nowTs || Date.now()) - (d.offline.lastActiveTs || Date.now())) / 1000);
    if (diffSec < 7200) return 0; // < 2 hours
    var hours = Math.min(8, diffSec / 3600);
    return Math.round(hours * 45);
  }

  function claimOffline(mult, nowTs) {
    var d = get();
    var coins = getOfflineCoins(nowTs) * (mult || 1);
    d.totalCoins += coins;
    d.offline.lastActiveTs = nowTs || Date.now();
    save();
    return coins;
  }

  function recordLevelWin(levelId, stars, coins, ingredients) {
    var d = get();
    var prevStars = d.levelStars[levelId] || 0;
    if (stars > prevStars) d.levelStars[levelId] = stars;
    if (levelId >= d.unlockedLevel && levelId < 50) d.unlockedLevel = levelId + 1;
    d.totalCoins += coins || 0;
    d.totalIngredients += ingredients || 0;
    if (levelId >= 3) d.speed2xUnlocked = true;
    // Chapter unlocks
    if (levelId >= 10) {
      ['food_05', 'food_06', 'food_07', 'food_08'].forEach(function (fid) {
        if (d.unlockedFoods.indexOf(fid) === -1) d.unlockedFoods.push(fid);
      });
    }
    if (levelId >= 20) {
      ['food_09', 'food_10', 'food_11'].forEach(function (fid) {
        if (d.unlockedFoods.indexOf(fid) === -1) d.unlockedFoods.push(fid);
      });
    }
    d.offline.lastActiveTs = Date.now();
    save();
    return d;
  }

  function unlockAllForDebug() {
    var d = get();
    d.unlockedLevel = 50;
    d.speed2xUnlocked = true;
    d.totalCoins = Math.max(d.totalCoins, 2000);
    d.totalIngredients = Math.max(d.totalIngredients, 120);
    d.unlockedFoods = Object.keys(NS.Config.FOODS);
    d.seenEnemies = NS.Config.ENEMY_CODEX_KEYS.slice();
    d.seenBosses = NS.Config.BOSS_CODEX_KEYS.slice();
    for (var lv = 1; lv <= 50; lv++) {
      if (!d.levelStars[lv]) d.levelStars[lv] = 3;
    }
    save();
    return d;
  }

  function getRedDots() {
    var d = get();
    var today = todayStr();
    var signin = d.signin.lastClaimDate !== today && d.signin.daysClaimed < 7;
    var supplyBox = NS.Ad ? NS.Ad.canWatch('AD_07') : (d.supplyBox.used < 3);

    var codex = false;
    var i;
    for (i = 0; i < d.unlockedFoods.length; i++) {
      if (!d.codexClaimed['foods:' + d.unlockedFoods[i]]) { codex = true; break; }
    }
    if (!codex) {
      for (i = 0; i < d.seenEnemies.length; i++) {
        if (!d.codexClaimed['enemies:' + d.seenEnemies[i]]) { codex = true; break; }
      }
    }
    if (!codex) {
      for (i = 0; i < d.seenBosses.length; i++) {
        if (!d.codexClaimed['bosses:' + d.seenBosses[i]]) { codex = true; break; }
      }
    }

    var achieve = false;
    var achList = NS.Config ? NS.Config.ACHIEVEMENTS : [];
    for (i = 0; i < achList.length; i++) {
      var a = achList[i];
      if (!d.achievements.claimed[a.id] && (d.achievements.stats[a.stat] || 0) >= a.target) {
        achieve = true;
        break;
      }
    }

    var decor = false;
    var stars = getTotalStars();
    var decorList = NS.Config ? NS.Config.DECOR_ITEMS : [];
    for (i = 0; i < decorList.length; i++) {
      var it = decorList[i];
      if ((d.decor[it.id] || 0) === 0 && stars >= it.starCost && d.totalIngredients >= it.ingCost) {
        decor = true;
        break;
      }
    }

    var starChest = false;
    var chestList = NS.Config ? NS.Config.STAR_CHESTS : [];
    for (i = 0; i < chestList.length; i++) {
      var ch = chestList[i];
      if (!d.claimedStarChests[ch.id] && stars >= ch.stars) {
        starChest = true;
        break;
      }
    }

    return {
      signin: signin,
      supplyBox: supplyBox,
      codex: codex,
      achieve: achieve,
      decor: decor,
      starChest: starChest
    };
  }

  function claimStarChest(chestId) {
    var d = get();
    if (d.claimedStarChests[chestId]) return { ok: false, reason: 'ALREADY_CLAIMED' };
    var list = NS.Config ? NS.Config.STAR_CHESTS : [];
    var chest = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === chestId) { chest = list[i]; break; }
    }
    if (!chest) return { ok: false, reason: 'NOT_FOUND' };
    if (getTotalStars() < chest.stars) return { ok: false, reason: 'NOT_ENOUGH_STARS' };
    d.claimedStarChests[chestId] = true;
    d.totalCoins += chest.coins;
    d.totalIngredients += chest.ingredients;
    d.skinShards += chest.shards;
    save();
    return { ok: true, chest: chest };
  }

  function claimAllCodex() {
    var d = get();
    var count = 0;
    var groups = [
      { g: 'foods', list: d.unlockedFoods },
      { g: 'enemies', list: d.seenEnemies },
      { g: 'bosses', list: d.seenBosses }
    ];
    for (var gi = 0; gi < groups.length; gi++) {
      var grp = groups[gi];
      for (var i = 0; i < grp.list.length; i++) {
        var key = grp.g + ':' + grp.list[i];
        if (!d.codexClaimed[key]) {
          d.codexClaimed[key] = true;
          d.totalCoins += 40;
          count++;
        }
      }
    }
    if (count > 0) save();
    return { count: count, coins: count * 40 };
  }

  function claimAllAchievements() {
    var d = get();
    var achList = NS.Config ? NS.Config.ACHIEVEMENTS : [];
    var count = 0;
    var coins = 0;
    for (var i = 0; i < achList.length; i++) {
      var a = achList[i];
      if (!d.achievements.claimed[a.id] && (d.achievements.stats[a.stat] || 0) >= a.target) {
        d.achievements.claimed[a.id] = true;
        d.totalCoins += a.rewardCoins;
        d.achievements.equippedTitle = a.title;
        count++;
        coins += a.rewardCoins;
      }
    }
    if (count > 0) save();
    return { count: count, coins: coins };
  }

  function getFoodMetaLevel(foodId) {
    var d = get();
    if (!d.foodLevels) d.foodLevels = {};
    return Math.max(1, d.foodLevels[foodId] || 1);
  }

  function getMetaCritDmgBonus() {
    var d = get();
    var extraLevels = 0;
    var foods = d.unlockedFoods || [];
    for (var i = 0; i < foods.length; i++) {
      var lv = getFoodMetaLevel(foods[i]);
      if (lv > 1) extraLevels += (lv - 1);
    }
    return Number((0.06 + extraLevels * 0.02).toFixed(4));
  }

  function upgradeFoodMeta(foodId) {
    var d = get();
    if ((d.unlockedFoods || []).indexOf(foodId) === -1) return { ok: false, reason: 'LOCKED' };
    var curLv = getFoodMetaLevel(foodId);
    if (curLv >= 10) return { ok: false, reason: 'MAX_LEVEL' };
    var cost = curLv * 5;
    if (d.totalIngredients < cost) return { ok: false, reason: 'NO_ING', need: cost - d.totalIngredients };
    d.totalIngredients -= cost;
    if (!d.foodLevels) d.foodLevels = {};
    d.foodLevels[foodId] = curLv + 1;
    save();
    return { ok: true, level: curLv + 1, cost: cost, critBonusPct: Math.round(getMetaCritDmgBonus() * 100) };
  }

  function isRunDoubled(runId) {
    var d = get();
    return Boolean(runId && d.doubledRuns && d.doubledRuns[runId]);
  }

  function markRunDoubled(runId) {
    if (!runId) return;
    var d = get();
    if (!d.doubledRuns) d.doubledRuns = {};
    d.doubledRuns[runId] = true;
    save();
  }

  return {
    get: get,
    load: load,
    save: save,
    reset: reset,
    getTotalStars: getTotalStars,
    getGlobalDecorAtkBonus: getGlobalDecorAtkBonus,
    upgradeDecor: upgradeDecor,
    markEnemySeen: markEnemySeen,
    claimCodexReward: claimCodexReward,
    claimAllCodex: claimAllCodex,
    claimSignin: claimSignin,
    recordStats: recordStats,
    claimAchievement: claimAchievement,
    claimAllAchievements: claimAllAchievements,
    equipTitle: equipTitle,
    getOfflineCoins: getOfflineCoins,
    claimOffline: claimOffline,
    recordLevelWin: recordLevelWin,
    unlockAllForDebug: unlockAllForDebug,
    getRedDots: getRedDots,
    claimStarChest: claimStarChest,
    getFoodMetaLevel: getFoodMetaLevel,
    getMetaCritDmgBonus: getMetaCritDmgBonus,
    upgradeFoodMeta: upgradeFoodMeta,
    isRunDoubled: isRunDoubled,
    markRunDoubled: markRunDoubled,
    isMemoryFallback: isMemoryFallback
  };
});
