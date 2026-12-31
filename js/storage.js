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
  var BACKUP_KEY = 'night_snack_save_v2_bak';
  var SCHEMA_VERSION = 3;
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

  function genSaveId() {
    return 'ns_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function defaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      saveId: genSaveId(),
      updatedAt: Date.now(),
      unlockedLevel: 1,
      levelStars: {},
      levelAllClear: {},
      claimedStarChests: {},
      totalCoins: 0,
      totalIngredients: 0,
      summonTickets: 0,
      skinShards: 0,
      trialSkinTickets: 0,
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
      tutorialV14: { completed: false, skipped: false, step: 0 },
      playerName: '',
      hasNamedChef: false,
      lastPraiseThemeIds: [],
      settings: { music: true, sfx: true, vibration: true, quality: 'high', bgmTrack: 'auto', homeBgTheme: 'auto' },
      adStats: { day: todayStr(), totalCount: 0, fallbackCount: 0, dailySlots: {} },
      skins: { golden_burger: false },
      privilege: { adFreeForever: false, adFreeTickets: 0 },
      foodStats: {},
      levelDpsHistory: [],
      talents: { talent_gold: 0, talent_atk: 0, talent_slot: 0 },
      shop: { dailyFreeDate: '', adWatchMilestone: 0 },
      gacha: { day: todayStr(), freeUsed: 0, pityCounter: 0, totalPulls: 0 },
      foodSkins: { unlocked: {}, equipped: {}, adProgress: {} },
      enemySkins: { unlocked: {}, equipped: {}, adProgress: {} },
      winStreak: 0,
      levelFailStreak: {},
      shortcutPrompted: false,
      shortcutClaimed: false,
      dailyQuests: { date: todayStr(), wins: 0, merges: 0, propsOrDaily: 0, claimed: {}, chestClaimed: false }
    };
  }

  function readKeyRaw(key) {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    try {
      if (api && api.getStorageSync) return api.getStorageSync(key) || '';
    } catch (e) {}
    try {
      var ls = getSafeLocalStorage();
      if (ls) return ls.getItem(key) || '';
    } catch (e2) {
      _useMemoryOnly = true;
    }
    return _memoryStore[key] || '';
  }

  function writeKeyRaw(key, str) {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    try {
      if (api && api.setStorageSync) { api.setStorageSync(key, str); return; }
    } catch (e) {}
    try {
      var ls = getSafeLocalStorage();
      if (ls) { ls.setItem(key, str); return; }
    } catch (e2) {
      _useMemoryOnly = true;
    }
    _memoryStore[key] = str;
  }

  var _data = null;

  function ensureDailyQuests(d) {
    var today = todayStr();
    if (!d.dailyQuests || d.dailyQuests.date !== today) {
      d.dailyQuests = { date: today, wins: 0, merges: 0, propsOrDaily: 0, claimed: {}, chestClaimed: false };
    }
    if (!d.dailyQuests.claimed || typeof d.dailyQuests.claimed !== 'object') {
      d.dailyQuests.claimed = {};
    }
    return d.dailyQuests;
  }

  function hydrateSaveObj(p, def) {
    var merged = Object.assign({}, def, p);
    merged.schemaVersion = SCHEMA_VERSION;
    merged.saveId = p.saveId || def.saveId;
    merged.updatedAt = p.updatedAt || Date.now();
    merged.levelStars = p.levelStars || {};
    merged.levelAllClear = p.levelAllClear || {};
    merged.claimedStarChests = p.claimedStarChests || {};
    merged.unlockedFoods = Array.isArray(p.unlockedFoods) ? p.unlockedFoods.slice() : def.unlockedFoods;
    merged.foodLevels = Object.assign({}, def.foodLevels, p.foodLevels || {});
    merged.doubledRuns = p.doubledRuns || {};
    merged.seenEnemies = Array.isArray(p.seenEnemies) ? p.seenEnemies.slice() : def.seenEnemies;
    merged.seenBosses = Array.isArray(p.seenBosses) ? p.seenBosses.slice() : [];
    merged.codexClaimed = p.codexClaimed || {};
    merged.decor = Object.assign({}, def.decor, p.decor || {});
    merged.signin = Object.assign({}, def.signin, p.signin || {});
    merged.daily = Object.assign({}, def.daily, p.daily || {});
    merged.achievements = Object.assign({}, def.achievements, p.achievements || {});
    merged.achievements.stats = Object.assign({}, def.achievements.stats, (p.achievements && p.achievements.stats) || {});
    merged.achievements.claimed = (p.achievements && p.achievements.claimed) || {};
    merged.supplyBox = Object.assign({}, def.supplyBox, p.supplyBox || {});
    merged.offline = Object.assign({}, def.offline, p.offline || {});
    merged.tutorialDone = Object.assign({}, def.tutorialDone, p.tutorialDone || {});
    merged.tutorialV14 = Object.assign({}, def.tutorialV14, p.tutorialV14 || {});
    merged.playerName = typeof p.playerName === 'string' ? p.playerName : '';
    merged.hasNamedChef = Boolean(p.hasNamedChef || (merged.playerName && merged.playerName.length > 0));
    merged.lastPraiseThemeIds = Array.isArray(p.lastPraiseThemeIds) ? p.lastPraiseThemeIds.slice(0, 5) : [];
    merged.settings = Object.assign({}, def.settings, p.settings || {});
    merged.settings.muted = Boolean(merged.settings.muted);
    merged.settings.cleanVfx = merged.settings.cleanVfx !== false;
    merged.adStats = Object.assign({}, def.adStats, p.adStats || {});
    merged.adStats.fallbackCount = (p.adStats && typeof p.adStats.fallbackCount === 'number') ? p.adStats.fallbackCount : 0;
    merged.adStats.dailySlots = (p.adStats && p.adStats.dailySlots) || {};
    merged.skins = Object.assign({}, def.skins, p.skins || {});
    merged.privilege = Object.assign({}, def.privilege, p.privilege || {});
    merged.foodStats = Object.assign({}, def.foodStats, p.foodStats || {});
    merged.levelDpsHistory = Array.isArray(p.levelDpsHistory) ? p.levelDpsHistory.slice(0, 20) : [];
    merged.talents = Object.assign({}, def.talents, p.talents || {});
    merged.shop = Object.assign({}, def.shop, p.shop || {});
    merged.gacha = Object.assign({}, def.gacha, p.gacha || {});
    merged.trialSkinTickets = typeof p.trialSkinTickets === 'number' ? p.trialSkinTickets : 0;
    merged.foodSkins = Object.assign({}, def.foodSkins, p.foodSkins || {});
    merged.foodSkins.unlocked = Object.assign({}, (p.foodSkins && p.foodSkins.unlocked) || {});
    merged.foodSkins.equipped = Object.assign({}, (p.foodSkins && p.foodSkins.equipped) || {});
    merged.foodSkins.adProgress = Object.assign({}, (p.foodSkins && p.foodSkins.adProgress) || {});
    merged.enemySkins = Object.assign({}, def.enemySkins, p.enemySkins || {});
    merged.enemySkins.unlocked = Object.assign({}, (p.enemySkins && p.enemySkins.unlocked) || {});
    merged.enemySkins.equipped = Object.assign({}, (p.enemySkins && p.enemySkins.equipped) || {});
    merged.enemySkins.adProgress = Object.assign({}, (p.enemySkins && p.enemySkins.adProgress) || {});
    merged.winStreak = typeof p.winStreak === 'number' ? Math.max(0, p.winStreak) : 0;
    merged.levelFailStreak = Object.assign({}, p.levelFailStreak || {});
    merged.shortcutPrompted = Boolean(p.shortcutPrompted);
    merged.shortcutClaimed = Boolean(p.shortcutClaimed || p.miniProgramAdded);
    merged.dailyQuests = Object.assign({}, def.dailyQuests, p.dailyQuests || {});
    merged.dailyQuests.claimed = Object.assign({}, (p.dailyQuests && p.dailyQuests.claimed) || {});
    return merged;
  }

  function tryParseRaw(raw, def) {
    if (!raw) return null;
    try {
      var p = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!p || typeof p !== 'object') return null;
      return hydrateSaveObj(p, def);
    } catch (e) {
      return null;
    }
  }

  function load() {
    var def = defaultData();
    var parsed = tryParseRaw(readKeyRaw(STORAGE_KEY), def);
    if (!parsed) {
      parsed = tryParseRaw(readKeyRaw(BACKUP_KEY), def);
    }
    _data = parsed || def;
    var today = todayStr();
    if (_data.daily.date !== today) {
      _data.daily = { date: today, completed: false, retriesUsed: 0, bestTime: 0 };
    }
    if (_data.supplyBox.day !== today) {
      _data.supplyBox = { day: today, used: 0 };
    }
    if (_data.adStats.day !== today) {
      _data.adStats = { day: today, totalCount: 0, fallbackCount: 0, dailySlots: {} };
    }
    if (!_data.gacha || _data.gacha.day !== today) {
      var prevPity = (_data.gacha && _data.gacha.pityCounter) || 0;
      var prevTotal = (_data.gacha && _data.gacha.totalPulls) || 0;
      _data.gacha = { day: today, freeUsed: 0, pityCounter: prevPity, totalPulls: prevTotal };
    }
    ensureDailyQuests(_data);
    return _data;
  }

  function get() {
    if (!_data) load();
    return _data;
  }

  function save(opts) {
    if (!_data) load();
    _data.schemaVersion = SCHEMA_VERSION;
    _data.updatedAt = Date.now();
    var json = JSON.stringify(_data);
    writeKeyRaw(STORAGE_KEY, json);
    writeKeyRaw(BACKUP_KEY, json);
    if ((!opts || !opts.skipCloudSync) && NS.CloudSync && typeof NS.CloudSync.scheduleUpload === 'function') {
      NS.CloudSync.scheduleUpload((opts && opts.reason) || 'save');
    }
    return _data;
  }

  function exportSnapshot() {
    return JSON.parse(JSON.stringify(get()));
  }

  function unionArray(arrA, arrB) {
    var out = Array.isArray(arrA) ? arrA.slice() : [];
    if (Array.isArray(arrB)) {
      for (var i = 0; i < arrB.length; i++) {
        if (out.indexOf(arrB[i]) === -1) out.push(arrB[i]);
      }
    }
    return out;
  }

  function unionBoolMap(mapA, mapB) {
    var out = Object.assign({}, mapA || {});
    if (mapB && typeof mapB === 'object') {
      Object.keys(mapB).forEach(function (k) {
        if (mapB[k]) out[k] = true;
      });
    }
    return out;
  }

  function maxNumMap(mapA, mapB) {
    var out = Object.assign({}, mapA || {});
    if (mapB && typeof mapB === 'object') {
      Object.keys(mapB).forEach(function (k) {
        var v = Number(mapB[k] || 0);
        if (v > (Number(out[k]) || 0)) out[k] = v;
      });
    }
    return out;
  }

  function mergeRemoteSave(remote) {
    if (!remote || typeof remote !== 'object') return { merged: false, changed: false };
    var local = get();
    var r = hydrateSaveObj(remote, defaultData());
    var beforeJson = JSON.stringify(local);

    local.unlockedLevel = Math.max(local.unlockedLevel || 1, r.unlockedLevel || 1);
    local.levelStars = maxNumMap(local.levelStars, r.levelStars);
    local.claimedStarChests = unionBoolMap(local.claimedStarChests, r.claimedStarChests);
    local.endlessBestWave = Math.max(local.endlessBestWave || 0, r.endlessBestWave || 0);
    local.speed2xUnlocked = Boolean(local.speed2xUnlocked || r.speed2xUnlocked);

    local.unlockedFoods = unionArray(local.unlockedFoods, r.unlockedFoods);
    local.seenEnemies = unionArray(local.seenEnemies, r.seenEnemies);
    local.seenBosses = unionArray(local.seenBosses, r.seenBosses);
    local.foodLevels = maxNumMap(local.foodLevels, r.foodLevels);
    local.decor = maxNumMap(local.decor, r.decor);
    local.codexClaimed = unionBoolMap(local.codexClaimed, r.codexClaimed);
    local.doubledRuns = unionBoolMap(local.doubledRuns, r.doubledRuns);
    local.tutorialDone = unionBoolMap(local.tutorialDone, r.tutorialDone);
    if (r.tutorialV14 && (r.tutorialV14.completed || r.tutorialV14.skipped)) {
      local.tutorialV14 = Object.assign({}, local.tutorialV14 || {}, r.tutorialV14);
    }
    if (!local.playerName && r.playerName) {
      local.playerName = r.playerName;
      local.hasNamedChef = true;
    }
    local.skins = unionBoolMap(local.skins, r.skins);
      local.talents = maxNumMap(local.talents, r.talents);
      if (r.gacha) {
        if (!local.gacha) local.gacha = { day: todayStr(), freeUsed: 0, pityCounter: 0, totalPulls: 0 };
        local.gacha.totalPulls = Math.max(local.gacha.totalPulls || 0, r.gacha.totalPulls || 0);
      }
    if (r.foodStats && typeof r.foodStats === 'object') {
      if (!local.foodStats) local.foodStats = {};
      Object.keys(r.foodStats).forEach(function (fid) {
        var rf = r.foodStats[fid] || {};
        var lf = local.foodStats[fid] || { totalDmg: 0, bestBattleDmg: 0, lastBattleDmg: 0, kills: 0, highestLv: 1 };
        local.foodStats[fid] = {
          totalDmg: Math.max(lf.totalDmg || 0, rf.totalDmg || 0),
          bestBattleDmg: Math.max(lf.bestBattleDmg || 0, rf.bestBattleDmg || 0),
          lastBattleDmg: (rNewer ? rf.lastBattleDmg : lf.lastBattleDmg) || 0,
          kills: Math.max(lf.kills || 0, rf.kills || 0),
          highestLv: Math.max(lf.highestLv || 1, rf.highestLv || 1)
        };
      });
    }

    local.achievements.stats = maxNumMap(local.achievements.stats, r.achievements.stats);
    local.achievements.claimed = unionBoolMap(local.achievements.claimed, r.achievements.claimed);
    if (!local.achievements.equippedTitle && r.achievements.equippedTitle) {
      local.achievements.equippedTitle = r.achievements.equippedTitle;
    }

    if ((r.signin.daysClaimed || 0) > (local.signin.daysClaimed || 0)) {
      local.signin.daysClaimed = r.signin.daysClaimed;
    }
    if (r.signin.lastClaimDate && (!local.signin.lastClaimDate || r.signin.lastClaimDate > local.signin.lastClaimDate)) {
      local.signin.lastClaimDate = r.signin.lastClaimDate;
    }

    var rNewer = (r.updatedAt || 0) > (local.updatedAt || 0);
    if (rNewer) {
      local.totalCoins = r.totalCoins;
      local.totalIngredients = r.totalIngredients;
      local.summonTickets = r.summonTickets;
      local.skinShards = r.skinShards;
      local.privilege = Object.assign({}, local.privilege, r.privilege);
      local.settings = Object.assign({}, local.settings, r.settings);
    }

    var changed = JSON.stringify(local) !== beforeJson;
    if (changed) save({ skipCloudSync: true });
    return { merged: true, changed: changed };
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

  function getChapterStars(chapterId) {
    var d = get();
    var ch = Math.max(1, Math.min(8, chapterId || 1));
    var startLv = (ch - 1) * 10 + 1;
    var endLv = ch * 10;
    var sum = 0;
    for (var lv = startLv; lv <= endLv; lv++) {
      sum += (d.levelStars && d.levelStars[lv]) || 0;
    }
    return Math.min(30, sum);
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
    if (diffSec < 900) return 0; // < 15 minutes
    var mins = Math.min(480, diffSec / 60); // cap at 8 hours
    return Math.max(12, Math.round(mins * 0.8)); // 15min=12, 60min=48, 8h=384
  }

  function claimOffline(mult, nowTs) {
    var d = get();
    var coins = getOfflineCoins(nowTs) * (mult || 1);
    d.totalCoins += coins;
    d.offline.lastActiveTs = nowTs || Date.now();
    save();
    return coins;
  }

  var DEFAULT_HERO_UNLOCKS = [
    { level: 2, foodIds: ['food_05'] },
    { level: 4, foodIds: ['food_06'] },
    { level: 6, foodIds: ['food_07'] },
    { level: 9, foodIds: ['food_08'] },
    { level: 10, foodIds: ['food_05', 'food_06', 'food_07', 'food_08'] },
    { level: 20, foodIds: ['food_09', 'food_10', 'food_11'] },
    { level: 30, foodIds: ['food_13', 'food_14', 'food_15'] },
    { level: 40, foodIds: ['food_16', 'food_17', 'food_18'] }
  ];

  function recordLevelWin(levelId, stars, coins, ingredients, allPropsCleared) {
    var d = get();
    var prevStars = d.levelStars[levelId] || 0;
    if (stars > prevStars) d.levelStars[levelId] = stars;
    if (allPropsCleared) {
      d.levelAllClear = d.levelAllClear || {};
      d.levelAllClear[levelId] = true;
    }
    if (levelId >= d.unlockedLevel && levelId < 80) d.unlockedLevel = levelId + 1;
    d.totalCoins += coins || 0;
    d.totalIngredients += ingredients || 0;
    if (levelId >= 2) d.speed2xUnlocked = true;
    d.winStreak = (d.winStreak || 0) + 1;
    if (!d.levelFailStreak) d.levelFailStreak = {};
    d.levelFailStreak[levelId] = 0;

    var milestones = (NS.Config && NS.Config.HERO_UNLOCK_MILESTONES) || DEFAULT_HERO_UNLOCKS;
    if (!d.foodLevels) d.foodLevels = {};
    for (var mi = 0; mi < milestones.length; mi++) {
      var m = milestones[mi];
      if (levelId >= m.level) {
        for (var fi = 0; fi < m.foodIds.length; fi++) {
          var fid = m.foodIds[fi];
          if (d.unlockedFoods.indexOf(fid) === -1) d.unlockedFoods.push(fid);
          d.foodLevels[fid] = d.foodLevels[fid] || 1;
        }
      }
    }
    d.offline.lastActiveTs = Date.now();
    save();
    return d;
  }

  function recordLevelFail(levelId) {
    var d = get();
    d.winStreak = 0;
    if (!d.levelFailStreak) d.levelFailStreak = {};
    d.levelFailStreak[levelId] = (d.levelFailStreak[levelId] || 0) + 1;
    save();
    return d.levelFailStreak[levelId];
  }

  function getLevelFailStreak(levelId) {
    var d = get();
    return (d.levelFailStreak && d.levelFailStreak[levelId]) || 0;
  }

  function getWinStreakBonusPct(streakOpt) {
    var s = typeof streakOpt === 'number' ? streakOpt : ((get().winStreak) || 0);
    return s >= 2 ? Math.min(30, 10 + (s - 2) * 5) : 0;
  }

  function getNextHeroUnlockHint(saveArg) {
    var d = saveArg || get();
    var milestones = (NS.Config && NS.Config.HERO_UNLOCK_MILESTONES) || DEFAULT_HERO_UNLOCKS;
    var unlocked = d.unlockedFoods || [];
    var clearedMax = Math.max(0, (d.unlockedLevel || 1) - 1);
    for (var i = 0; i < milestones.length; i++) {
      var m = milestones[i];
      for (var j = 0; j < m.foodIds.length; j++) {
        var fid = m.foodIds[j];
        if (unlocked.indexOf(fid) === -1) {
          var fCfg = NS.Config && NS.Config.FOODS && NS.Config.FOODS[fid];
          return {
            targetLevel: m.level,
            remainLevels: Math.max(1, m.level - clearedMax),
            foodId: fid,
            foodName: (fCfg && fCfg.name) || fid
          };
        }
      }
    }
    return null;
  }

  function getDailyQuestState() {
    var d = get();
    var dq = ensureDailyQuests(d);
    var list = (NS.Config && NS.Config.DAILY_QUESTS) || [
      { id: 'dq_win', title: '通关任意 1 关', stat: 'wins', target: 1, rewardCoins: 80, rewardLabel: '金币×80' },
      { id: 'dq_merge', title: '局内累计合成 8 次', stat: 'merges', target: 8, rewardIngredients: 6, rewardLabel: '食材×6' },
      { id: 'dq_prop_daily', title: '敲碎 5 个障碍或过每日挑战', stat: 'propsOrDaily', target: 5, rewardTickets: 1, rewardCoins: 120, rewardLabel: '券×1+120币' }
    ];
    var chestCfg = (NS.Config && NS.Config.DAILY_QUEST_CHEST) || { rewardShards: 3, rewardCoins: 150, rewardLabel: '碎片×3+150币' };
    var quests = [];
    var allDone = true;
    for (var i = 0; i < list.length; i++) {
      var cfg = list[i];
      var cur = Math.min(cfg.target, Number(dq[cfg.stat] || 0));
      var done = cur >= cfg.target;
      var claimed = Boolean(dq.claimed && dq.claimed[cfg.id]);
      if (!done) allDone = false;
      quests.push({
        cfg: cfg,
        cur: cur,
        target: cfg.target,
        done: done,
        claimed: claimed,
        canClaim: done && !claimed
      });
    }
    var chestClaimed = Boolean(dq.chestClaimed);
    return {
      quests: quests,
      allDone: allDone,
      chestClaimed: chestClaimed,
      canClaimChest: allDone && !chestClaimed,
      chestCfg: chestCfg
    };
  }

  function recordDailyQuestProgress(delta) {
    if (!delta) return;
    var d = get();
    var dq = ensureDailyQuests(d);
    if (delta.wins) dq.wins = (dq.wins || 0) + Number(delta.wins);
    if (delta.merges) dq.merges = (dq.merges || 0) + Number(delta.merges);
    if (delta.props) dq.propsOrDaily = (dq.propsOrDaily || 0) + Number(delta.props);
    if (delta.dailyWin && delta.dailyWin > 0) dq.propsOrDaily = Math.max(dq.propsOrDaily || 0, 5);
    save();
  }

  function claimDailyQuest(questId) {
    var d = get();
    var dq = ensureDailyQuests(d);
    var st = getDailyQuestState();
    var found = null;
    for (var i = 0; i < st.quests.length; i++) {
      if (st.quests[i].cfg.id === questId) { found = st.quests[i]; break; }
    }
    if (!found) return { ok: false, reason: 'NOT_FOUND' };
    if (found.claimed) return { ok: false, reason: 'CLAIMED' };
    if (!found.done) return { ok: false, reason: 'NOT_DONE' };
    dq.claimed[questId] = true;
    var cfg = found.cfg;
    if (cfg.rewardCoins) d.totalCoins = (d.totalCoins || 0) + cfg.rewardCoins;
    if (cfg.rewardIngredients) d.totalIngredients = (d.totalIngredients || 0) + cfg.rewardIngredients;
    if (cfg.rewardTickets) d.summonTickets = (d.summonTickets || 0) + cfg.rewardTickets;
    save();
    return { ok: true, quest: cfg };
  }

  function claimDailyQuestChest() {
    var d = get();
    var dq = ensureDailyQuests(d);
    var st = getDailyQuestState();
    if (dq.chestClaimed) return { ok: false, reason: 'CLAIMED' };
    if (!st.allDone) return { ok: false, reason: 'NOT_DONE' };
    dq.chestClaimed = true;
    var shards = (st.chestCfg && st.chestCfg.rewardShards) || 3;
    var coins = (st.chestCfg && st.chestCfg.rewardCoins) || 150;
    d.skinShards = (d.skinShards || 0) + shards;
    d.totalCoins = (d.totalCoins || 0) + coins;
    save();
    return { ok: true, shards: shards, coins: coins };
  }

  function hasClaimableDailyQuest() {
    var st = getDailyQuestState();
    if (st.canClaimChest) return true;
    for (var i = 0; i < st.quests.length; i++) {
      if (st.quests[i].canClaim) return true;
    }
    return false;
  }

  function getDefeatDiagnosis(saveArg) {
    var d = saveArg || get();
    var unlocked = (d.unlockedFoods || []).slice();
    var fStats = d.foodStats || {};
    unlocked.sort(function (a, b) {
      var da = (fStats[a] && fStats[a].totalDmg) || 0;
      var db = (fStats[b] && fStats[b].totalDmg) || 0;
      return db - da;
    });
    for (var i = 0; i < unlocked.length; i++) {
      var fid = unlocked[i];
      var curLv = (d.foodLevels && d.foodLevels[fid]) || 1;
      if (curLv < 10 && (d.totalIngredients || 0) >= curLv * 5) {
        var fCfg = NS.Config && NS.Config.FOODS && NS.Config.FOODS[fid];
        var fName = (fCfg && fCfg.name) || fid;
        return {
          kind: 'upgrade_food',
          foodId: fid,
          foodName: fName,
          text: '💡 【' + fName + '】可升级（攻+18%）',
          btnLabel: '去升级',
          actionId: 'btn_defeat_go_upgrade'
        };
      }
    }
    var decorList = (NS.Config && NS.Config.DECOR_ITEMS) || [];
    var stars = 0;
    Object.keys(d.levelStars || {}).forEach(function (k) { stars += d.levelStars[k] || 0; });
    for (var di = 0; di < decorList.length; di++) {
      var it = decorList[di];
      if (((d.decor && d.decor[it.id]) || 0) === 0 && stars >= it.starCost && (d.totalIngredients || 0) >= it.ingCost) {
        return {
          kind: 'decor',
          decorId: it.id,
          text: '💡 装修厨房可永久全队攻+5%',
          btnLabel: '去装修',
          actionId: 'btn_defeat_go_decor'
        };
      }
    }
    var talentList = (NS.Config && NS.Config.CHEF_TALENTS) || [];
    for (var ti = 0; ti < talentList.length; ti++) {
      var tl = talentList[ti];
      var tLv = (d.talents && d.talents[tl.id]) || 0;
      var maxLv = tl.maxLv || 10;
      var cost = (tl.baseCost || 100) + tLv * (tl.stepCost || 80);
      if (tLv < maxLv && (d.totalCoins || 0) >= cost) {
        return {
          kind: 'decor',
          talentId: tl.id,
          text: '💡 装修厨房可永久全队攻+5%',
          btnLabel: '去装修',
          actionId: 'btn_defeat_go_decor'
        };
      }
    }
    return {
      kind: 'tip',
      text: '💡 优先敲碎金色宝箱赚 160 金，同款拖动合成战力翻倍！',
      btnLabel: null,
      actionId: null
    };
  }

  function claimShortcutGuideReward() {
    var d = get();
    if (d.shortcutClaimed || d.miniProgramAdded) return { ok: false, already: true };
    d.shortcutClaimed = true;
    d.miniProgramAdded = true;
    d.shortcutPrompted = true;
    d.totalCoins = (d.totalCoins || 0) + 100;
    save({ reason: 'shortcut_guide' });
    return { ok: true, coins: 100 };
  }

  function unlockAllForDebug() {
    var d = get();
    d.unlockedLevel = 80;
    d.speed2xUnlocked = true;
    d.totalCoins = Math.max(d.totalCoins, 2000);
    d.totalIngredients = Math.max(d.totalIngredients, 120);
    d.unlockedFoods = Object.keys(NS.Config.FOODS);
    d.seenEnemies = NS.Config.ENEMY_CODEX_KEYS.slice();
    d.seenBosses = NS.Config.BOSS_CODEX_KEYS.slice();
    for (var lv = 1; lv <= 80; lv++) {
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

    var shop = !d.shop || d.shop.dailyFreeDate !== today;
    var gacha = !d.gacha || d.gacha.day !== today || (d.gacha.freeUsed || 0) < 1;

    return {
      signin: signin,
      supplyBox: supplyBox,
      codex: codex,
      achieve: achieve,
      decor: decor,
      starChest: starChest,
      shop: shop,
      gacha: gacha
    };
  }

  function getHomeRedDots() {
    var d = get();
    var raw = getRedDots();
    var out = {
      signin: raw.signin,
      supplyBox: raw.supplyBox,
      codex: raw.codex,
      achieve: raw.achieve,
      decor: raw.decor,
      starChest: raw.starChest,
      shop: raw.shop,
      gacha: raw.gacha,
      daily: !(d.daily && d.daily.completed) || hasClaimableDailyQuest()
    };
    // v1.9: 智能收敛底部 6 导航 Dock 红点，单屏最多突出 2 个高价值待领项，杜绝红点噪音
    var dockOrder = ['signin', 'daily', 'achieve', 'codex', 'shop', 'decor'];
    var dockLit = 0;
    for (var di = 0; di < dockOrder.length; di++) {
      var dk = dockOrder[di];
      if (out[dk]) {
        if (dockLit < 2) dockLit++;
        else out[dk] = false;
      }
    }
    if ((d.unlockedLevel || 1) <= 3) {
      var order = hasClaimableDailyQuest()
        ? ['signin', 'daily', 'gacha', 'supplyBox', 'codex', 'shop', 'starChest', 'decor', 'achieve']
        : ['signin', 'gacha', 'supplyBox', 'codex', 'shop', 'starChest', 'decor', 'achieve', 'daily'];
      var lit = 0;
      for (var i = 0; i < order.length; i++) {
        var k = order[i];
        if (out[k]) {
          if (lit < 2) lit++;
          else out[k] = false;
        }
      }
    }
    return out;
  }

  function claimAddMiniProgramTip() {
    var d = get();
    if (d.miniProgramAdded) return { ok: false, already: true };
    d.miniProgramAdded = true;
    d.totalCoins = (d.totalCoins || 0) + 50;
    save({ reason: 'add_miniprogram' });
    return { ok: true, coins: 50 };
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

  function recordBattleFoodStats(damageByFood, killsByFood, highestLvByFood) {
    var d = get();
    if (!d.foodStats) d.foodStats = {};
    Object.keys(d.foodStats).forEach(function (k) {
      if (d.foodStats[k]) d.foodStats[k].lastBattleDmg = 0;
    });
    var dmgMap = damageByFood || {};
    var killMap = killsByFood || {};
    var lvMap = highestLvByFood || {};
    var seen = {};
    Object.keys(dmgMap).forEach(function (k) { seen[k] = true; });
    Object.keys(killMap).forEach(function (k) { seen[k] = true; });
    Object.keys(lvMap).forEach(function (k) { seen[k] = true; });
    Object.keys(seen).forEach(function (fid) {
      if (!NS.Config || !NS.Config.FOODS || !NS.Config.FOODS[fid]) return;
      var cur = d.foodStats[fid] || { totalDmg: 0, bestBattleDmg: 0, lastBattleDmg: 0, kills: 0, highestLv: 1 };
      var dmg = Math.max(0, Math.round(dmgMap[fid] || 0));
      var kl = Math.max(0, Math.round(killMap[fid] || 0));
      var hLv = Math.max(1, Math.min(5, lvMap[fid] || 1));
      cur.totalDmg = (cur.totalDmg || 0) + dmg;
      cur.lastBattleDmg = dmg;
      if (dmg > (cur.bestBattleDmg || 0)) cur.bestBattleDmg = dmg;
      cur.kills = (cur.kills || 0) + kl;
      if (hLv > (cur.highestLv || 1)) cur.highestLv = hLv;
      d.foodStats[fid] = cur;
    });
    save({ reason: 'food_stats' });
    return d.foodStats;
  }

  function getTopDpsFoods(limit) {
    var d = get();
    var lim = Math.max(1, limit || 3);
    var stats = d.foodStats || {};
    var pool = (d.unlockedFoods && d.unlockedFoods.length) ? d.unlockedFoods.slice() : ['food_01', 'food_02', 'food_03'];
    Object.keys(stats).forEach(function (fid) {
      if (stats[fid] && stats[fid].totalDmg > 0 && pool.indexOf(fid) === -1) pool.push(fid);
    });
    var hasAnyDmg = false;
    for (var i = 0; i < pool.length; i++) {
      if (stats[pool[i]] && stats[pool[i]].totalDmg > 0) { hasAnyDmg = true; break; }
    }
    if (!hasAnyDmg) {
      return ['food_01', 'food_02', 'food_03'].slice(0, lim);
    }
    pool.sort(function (a, b) {
      var da = (stats[a] && stats[a].totalDmg) || 0;
      var db = (stats[b] && stats[b].totalDmg) || 0;
      if (db !== da) return db - da;
      var defOrder = { food_01: 1, food_02: 2, food_03: 3 };
      return (defOrder[a] || 99) - (defOrder[b] || 99);
    });
    var defaults = ['food_01', 'food_02', 'food_03'];
    for (var j = 0; j < defaults.length && pool.length < lim; j++) {
      if (pool.indexOf(defaults[j]) === -1) pool.push(defaults[j]);
    }
    return pool.slice(0, lim);
  }

  function getFoodDpsRanking(mode) {
    var d = get();
    var stats = d.foodStats || {};
    var foods = (NS.Config && NS.Config.FOODS) ? NS.Config.FOODS : {};
    var list = [];
    var isLast = mode === 'last';
    Object.keys(foods).forEach(function (fid) {
      var st = stats[fid];
      if (!st) return;
      var dmg = isLast ? (st.lastBattleDmg || 0) : (st.totalDmg || 0);
      if (dmg <= 0) return;
      list.push({
        foodId: fid,
        name: foods[fid].name,
        shortName: foods[fid].shortName,
        dmg: dmg,
        totalDmg: st.totalDmg || 0,
        bestBattleDmg: st.bestBattleDmg || 0,
        lastBattleDmg: st.lastBattleDmg || 0,
        kills: st.kills || 0,
        highestLv: st.highestLv || 1
      });
    });
    list.sort(function (a, b) { return b.dmg - a.dmg; });
    var topDmg = list.length > 0 ? Math.max(1, list[0].dmg) : 1;
    for (var i = 0; i < list.length; i++) {
      list[i].ratio = list[i].dmg / topDmg;
    }
    return list.slice(0, 8);
  }

  function getTalentLevel(id) {
    var d = get();
    return (d.talents && d.talents[id]) || 0;
  }

  function getTalentBonuses() {
    var gLv = getTalentLevel('talent_gold');
    var aLv = getTalentLevel('talent_atk');
    var sLv = getTalentLevel('talent_slot');
    return {
      startGold: gLv * 20,
      atkBonus: Number((aLv * 0.04).toFixed(4)),
      extraSlots: sLv
    };
  }

  function upgradeTalent(id) {
    var d = get();
    var list = (NS.Config && NS.Config.CHEF_TALENTS) || [];
    var item = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { item = list[i]; break; }
    }
    if (!item) return { ok: false, reason: 'NOT_FOUND' };
    if (!d.talents) d.talents = { talent_gold: 0, talent_atk: 0, talent_slot: 0 };
    var cur = d.talents[id] || 0;
    if (cur >= item.maxLv) return { ok: false, reason: 'MAX_LEVEL' };
    var cost = item.baseCost + cur * item.stepCost;
    if ((d.totalCoins || 0) < cost) return { ok: false, reason: 'NO_COINS', need: cost - (d.totalCoins || 0), cost: cost };
    d.totalCoins -= cost;
    d.talents[id] = cur + 1;
    save({ reason: 'talent_upgrade' });
    return { ok: true, level: cur + 1, cost: cost, item: item };
  }

  function claimShopDailyFree() {
    var d = get();
    if (!d.shop) d.shop = { dailyFreeDate: '', adWatchMilestone: 0 };
    var today = todayStr();
    if (d.shop.dailyFreeDate === today) return { ok: false, reason: 'CLAIMED_TODAY' };
    d.shop.dailyFreeDate = today;
    d.totalCoins += 100;
    d.totalIngredients += 3;
    save({ reason: 'shop_daily' });
    return { ok: true, coins: 100, ingredients: 3 };
  }

  function recordAdWatchProgress() {
    var d = get();
    if (!d.shop) d.shop = { dailyFreeDate: '', adWatchMilestone: 0 };
    if (!d.privilege) d.privilege = { adFreeForever: false, adFreeTickets: 0 };
    d.shop.adWatchMilestone = (d.shop.adWatchMilestone || 0) + 1;
    var granted = false;
    if (d.shop.adWatchMilestone >= 5) {
      d.shop.adWatchMilestone -= 5;
      d.privilege.adFreeTickets = (d.privilege.adFreeTickets || 0) + 1;
      granted = true;
    }
    save({ reason: 'ad_milestone' });
    return { progress: d.shop.adWatchMilestone, grantedTicket: granted, tickets: d.privilege.adFreeTickets };
  }

  function exchangeSkinShards() {
    var d = get();
    if (!d.skins) d.skins = { golden_burger: false };
    if (d.skins.golden_burger) return { ok: false, reason: 'ALREADY_OWNED' };
    if ((d.skinShards || 0) < 20) return { ok: false, reason: 'NO_SHARDS', need: 20 - (d.skinShards || 0) };
    d.skinShards -= 20;
    d.skins.golden_burger = true;
    save({ reason: 'skin_exchange' });
    return { ok: true };
  }

  function recordLevelDpsEntry(summary) {
    if (!summary) return [];
    var d = get();
    if (!Array.isArray(d.levelDpsHistory)) d.levelDpsHistory = [];
    var dmgMap = summary.damageByFood || {};
    var totalDmg = 0;
    Object.keys(dmgMap).forEach(function (k) { totalDmg += Math.max(0, Math.round(dmgMap[k] || 0)); });
    var bd = Array.isArray(summary.dpsBreakdown) ? summary.dpsBreakdown : [];
    var mvpId = summary.mvpFoodId || (bd[0] && bd[0].foodId) || 'food_01';
    var mvpCfg = (NS.Config && NS.Config.FOODS && NS.Config.FOODS[mvpId]) || { name: '汉堡队长' };
    var mvpDmg = (bd[0] && bd[0].dmg) || Math.round(dmgMap[mvpId] || 0);
    var lvTitle = summary.mode === 'endless'
      ? ('无尽第' + (summary.waveReached || 1) + '波')
      : (summary.mode === 'daily' ? '今日菜单' : ('第' + (summary.levelId || 1) + '关'));
    d.levelDpsHistory.unshift({
      levelId: summary.levelId || 1,
      mode: summary.mode || 'campaign',
      title: lvTitle,
      totalDmg: totalDmg,
      mvpId: mvpId,
      mvpName: mvpCfg.name,
      mvpDmg: mvpDmg,
      breakdown: bd.slice(0, 3),
      win: Boolean(summary.win),
      ts: Date.now()
    });
    if (d.levelDpsHistory.length > 20) d.levelDpsHistory.length = 20;
    save({ reason: 'level_dps' });
    return d.levelDpsHistory;
  }

  function recordBattleStats(summary) {
    if (!summary) return null;
    recordBattleFoodStats(summary.damageByFood, summary.killsByFood, summary.highestLvByFood);
    return recordLevelDpsEntry(summary);
  }

  function getLevelDpsHistory() {
    var d = get();
    return Array.isArray(d.levelDpsHistory) ? d.levelDpsHistory.slice() : [];
  }

  function _skinBucket(kind) {
    var d = get();
    var isEnemy = kind === 'enemy' || kind === 'enemies' || kind === 'bosses';
    var key = isEnemy ? 'enemySkins' : 'foodSkins';
    if (!d[key]) d[key] = { unlocked: {}, equipped: {}, adProgress: {} };
    if (!d[key].unlocked) d[key].unlocked = {};
    if (!d[key].equipped) d[key].equipped = {};
    if (!d[key].adProgress) d[key].adProgress = {};
    return { bucket: d[key], isEnemy: isEnemy };
  }

  function _skinTheme(isEnemy, skinId) {
    var cfg = NS.Config;
    if (!cfg) return null;
    var map = isEnemy ? cfg.ENEMY_SKIN_THEME_MAP : cfg.FOOD_SKIN_THEME_MAP;
    return (map && map[skinId]) || null;
  }

  function isFoodSkinUnlocked(foodId, skinId) {
    if (!skinId || skinId === 'default') return true;
    var b = _skinBucket('food').bucket;
    return Boolean(b.unlocked[foodId + ':' + skinId]);
  }

  function isEnemySkinUnlocked(enemyId, skinId) {
    if (!skinId || skinId === 'default') return true;
    var b = _skinBucket('enemy').bucket;
    return Boolean(b.unlocked[enemyId + ':' + skinId]);
  }

  function getEquippedFoodSkin(foodId) {
    var b = _skinBucket('food').bucket;
    var sk = b.equipped[foodId] || 'default';
    return isFoodSkinUnlocked(foodId, sk) ? sk : 'default';
  }

  function getEquippedEnemySkin(enemyId) {
    var b = _skinBucket('enemy').bucket;
    var sk = b.equipped[enemyId] || 'default';
    return isEnemySkinUnlocked(enemyId, sk) ? sk : 'default';
  }

  function getSkinAdProgress(kind, entityId, skinId) {
    var info = _skinBucket(kind);
    return info.bucket.adProgress[entityId + ':' + skinId] || 0;
  }

  function equipFoodSkin(foodId, skinId) {
    var sk = skinId || 'default';
    if (!isFoodSkinUnlocked(foodId, sk)) return { ok: false, reason: 'locked' };
    var b = _skinBucket('food').bucket;
    b.equipped[foodId] = sk;
    save({ reason: 'equip_food_skin' });
    return { ok: true, skinId: sk };
  }

  function equipEnemySkin(enemyId, skinId) {
    var sk = skinId || 'default';
    if (!isEnemySkinUnlocked(enemyId, sk)) return { ok: false, reason: 'locked' };
    var b = _skinBucket('enemy').bucket;
    b.equipped[enemyId] = sk;
    save({ reason: 'equip_enemy_skin' });
    return { ok: true, skinId: sk };
  }

  function advanceSkinAdUnlock(kind, entityId, skinId) {
    var info = _skinBucket(kind);
    var theme = _skinTheme(info.isEnemy, skinId);
    if (!theme || skinId === 'default') return { ok: false, reason: 'invalid_skin' };
    var k = entityId + ':' + skinId;
    if (info.bucket.unlocked[k]) {
      info.bucket.equipped[entityId] = skinId;
      save({ reason: 'skin_ad_already' });
      return { ok: true, progress: theme.adCost, target: theme.adCost, unlocked: true };
    }
    var cur = (info.bucket.adProgress[k] || 0) + 1;
    info.bucket.adProgress[k] = cur;
    var unlocked = cur >= theme.adCost;
    if (unlocked) {
      info.bucket.unlocked[k] = true;
      info.bucket.equipped[entityId] = skinId;
    }
    save({ reason: 'skin_ad_progress' });
    return { ok: true, progress: cur, target: theme.adCost, unlocked: unlocked };
  }

  function buySkinWithShards(kind, entityId, skinId) {
    var d = get();
    var info = _skinBucket(kind);
    var theme = _skinTheme(info.isEnemy, skinId);
    if (!theme || skinId === 'default') return { ok: false, reason: 'invalid_skin' };
    var k = entityId + ':' + skinId;
    if (info.bucket.unlocked[k]) {
      info.bucket.equipped[entityId] = skinId;
      save({ reason: 'skin_equip' });
      return { ok: true, already: true };
    }
    var cost = theme.shardCost || 5;
    if ((d.skinShards || 0) < cost) return { ok: false, reason: 'no_shards', need: cost };
    d.skinShards -= cost;
    info.bucket.unlocked[k] = true;
    info.bucket.equipped[entityId] = skinId;
    save({ reason: 'skin_shard_unlock' });
    return { ok: true, shardsLeft: d.skinShards };
  }

  function unlockSkinByIap(kind, entityId, skinId) {
    var cfg = NS.Config;
    if (!cfg || !cfg.MonetizationConfig || cfg.MonetizationConfig.ENABLE_IAP !== true) {
      return { ok: false, reason: 'iap_disabled' };
    }
    var info = _skinBucket(kind);
    var theme = _skinTheme(info.isEnemy, skinId);
    if (!theme || skinId === 'default') return { ok: false, reason: 'invalid_skin' };
    info.bucket.unlocked[entityId + ':' + skinId] = true;
    info.bucket.equipped[entityId] = skinId;
    save({ reason: 'skin_iap_unlock' });
    return { ok: true };
  }

  function getEnemyRosterKeys() {
    var cfg = NS.Config;
    if (!cfg) return [];
    var seen = {};
    var out = [];
    var list = (cfg.ENEMY_CODEX_KEYS || []).concat(cfg.BOSS_CODEX_KEYS || []);
    for (var i = 0; i < list.length; i++) {
      if (!seen[list[i]]) {
        seen[list[i]] = true;
        out.push(list[i]);
      }
    }
    return out;
  }

  function getNextZeigarnikGoal(saveArg) {
    var d = saveArg || get();
    var cfg = NS.Config || {};
    var stars = 0;
    var starMap = d.levelStars || {};
    Object.keys(starMap).forEach(function (k) { stars += starMap[k] || 0; });

    var candidates = [];
    var chests = cfg.STAR_CHESTS || [];
    for (var i = 0; i < chests.length; i++) {
      var ch = chests[i];
      if (!d.claimedStarChests || !d.claimedStarChests[ch.id]) {
        var r1 = Math.min(1, stars / Math.max(1, ch.stars));
        var rem1 = Math.max(0, ch.stars - stars);
        candidates.push({
          id: 'chest_' + ch.id,
          label: rem1 === 0 ? ('已达标！可领' + ch.label + ' (100%)') : ('差 ' + rem1 + '★ 领' + ch.label + ' (' + Math.round(r1 * 100) + '%)'),
          cur: Math.min(stars, ch.stars),
          target: ch.stars,
          remain: rem1,
          ratio: r1,
          isHot: r1 >= 0.80,
          theme: 'star'
        });
        break;
      }
    }

    var adCur = (d.shop && d.shop.adWatchMilestone) || 0;
    var r2 = Math.min(1, adCur / 5);
    var rem2 = Math.max(0, 5 - adCur);
    candidates.push({
      id: 'ad_ticket',
      label: rem2 === 0 ? '即将领取免广快通券！(100%)' : ('差 ' + rem2 + ' 次激励视频领免广券 (' + Math.round(r2 * 100) + '%)'),
      cur: Math.min(adCur, 5),
      target: 5,
      remain: rem2,
      ratio: r2,
      isHot: r2 >= 0.80,
      theme: 'gold'
    });

    var unlocked = d.unlockedFoods || ['food_01'];
    var mainFood = unlocked[0] || 'food_01';
    var fStats = d.foodStats || {};
    var bestDmg = -1;
    for (var fi = 0; fi < unlocked.length; fi++) {
      var fid = unlocked[fi];
      var flv = (d.foodLevels && d.foodLevels[fid]) || 1;
      if (flv >= 10) continue;
      var fd = (fStats[fid] && fStats[fid].totalDmg) || 0;
      if (fd > bestDmg) { bestDmg = fd; mainFood = fid; }
    }
    var curLv = (d.foodLevels && d.foodLevels[mainFood]) || 1;
    if (curLv < 10) {
      var ingCost = curLv * 5;
      var ingCur = d.totalIngredients || 0;
      var r3 = Math.min(1, ingCur / Math.max(1, ingCost));
      var rem3 = Math.max(0, ingCost - ingCur);
      var fName = (cfg.FOODS && cfg.FOODS[mainFood] && cfg.FOODS[mainFood].shortName) || '主力';
      candidates.push({
        id: 'food_up_' + mainFood,
        label: rem3 === 0 ? (fName + '可立即升星强化！(100%)') : ('差 ' + rem3 + ' 食材升' + fName + ' (' + Math.round(r3 * 100) + '%)'),
        cur: Math.min(ingCur, ingCost),
        target: ingCost,
        remain: rem3,
        ratio: r3,
        isHot: r3 >= 0.80,
        theme: 'gold'
      });
    }

    if (!d.skins || !d.skins.golden_burger) {
      var shCur = d.skinShards || 0;
      var r4 = Math.min(1, shCur / 20);
      var rem4 = Math.max(0, 20 - shCur);
      candidates.push({
        id: 'golden_burger_shards',
        label: rem4 === 0 ? '碎片已满！可兑换黄金汉堡王 (100%)' : ('差 ' + rem4 + ' 碎片换黄金汉堡王 (' + Math.round(r4 * 100) + '%)'),
        cur: Math.min(shCur, 20),
        target: 20,
        remain: rem4,
        ratio: r4,
        isHot: r4 >= 0.80,
        theme: 'star'
      });
    }

    var bestNear = null;
    var bestReady = null;
    var bestAny = candidates[0] || { id: 'chest_star_5', label: '差 5★ 领5★礼盒 (0%)', cur: 0, target: 5, remain: 5, ratio: 0, isHot: false, theme: 'star' };
    for (var ci = 0; ci < candidates.length; ci++) {
      var c = candidates[ci];
      if (c.ratio > 0 && c.ratio < 1) {
        if (!bestNear || c.ratio > bestNear.ratio) bestNear = c;
      } else if (c.ratio >= 1 && !bestReady) {
        bestReady = c;
      }
      if (c.ratio > bestAny.ratio) bestAny = c;
    }
    if (bestNear && bestNear.ratio >= 0.80) return bestNear;
    if (bestReady) return bestReady;
    return bestNear || bestAny;
  }

  function _syncGachaState() {
    var d = get();
    var today = todayStr();
    if (!d.gacha) d.gacha = { day: today, freeUsed: 0, pityCounter: 0, totalPulls: 0 };
    if (d.gacha.day !== today) {
      d.gacha.day = today;
      d.gacha.freeUsed = 0;
    }
    return d.gacha;
  }

  function getGachaState() {
    var g = _syncGachaState();
    var gCfg = (NS.Config && NS.Config.GACHA_CONFIG) || { singleCoinCost: 150, multiCoinCost: 680, pityLimit: 5, dailyFreeLimit: 1, dailyAdLimit: 5 };
    var adUsed = (NS.Ad && NS.Ad.getUsedCount) ? NS.Ad.getUsedCount('AD_11') : 0;
    var adLimit = (NS.Ad && NS.Ad.getLimit) ? NS.Ad.getLimit('AD_11') : gCfg.dailyAdLimit;
    var pityCur = g.pityCounter || 0;
    return {
      day: g.day,
      freeUsed: g.freeUsed || 0,
      freeRemaining: Math.max(0, gCfg.dailyFreeLimit - (g.freeUsed || 0)),
      adUsed: adUsed,
      adRemaining: Math.max(0, adLimit - adUsed),
      pityCounter: pityCur,
      pityLimit: gCfg.pityLimit,
      untilPity: Math.max(1, gCfg.pityLimit - pityCur),
      totalPulls: g.totalPulls || 0,
      singleCoinCost: gCfg.singleCoinCost,
      multiCoinCost: gCfg.multiCoinCost
    };
  }

  function _pickUnownedGachaSkin(rng) {
    var cfg = NS.Config || {};
    var collectorIds = cfg.COLLECTOR_SKIN_IDS || {};
    var foodThemes = (cfg.FOOD_SKIN_THEMES || []).filter(function (t) { return t.id !== 'default'; });
    var enemyThemes = (cfg.ENEMY_SKIN_THEMES || []).filter(function (t) { return t.id !== 'default'; });
    var foodKeys = Object.keys(cfg.FOODS || {});
    var enemyKeys = getEnemyRosterKeys();

    var collectorPool = [];
    var extraPool = [];
    var i, j, fid, eid, th;

    for (i = 0; i < foodKeys.length; i++) {
      fid = foodKeys[i];
      for (j = 0; j < foodThemes.length; j++) {
        th = foodThemes[j];
        if (!isFoodSkinUnlocked(fid, th.id)) {
          var fEntry = { kind: 'food', entityId: fid, entityName: cfg.FOODS[fid].shortName || cfg.FOODS[fid].name, skinId: th.id, skinName: th.name };
          if (collectorIds[fid]) collectorPool.push(fEntry);
          else extraPool.push(fEntry);
        }
      }
    }
    for (i = 0; i < enemyKeys.length; i++) {
      eid = enemyKeys[i];
      var eInfo = (cfg.ENEMIES && cfg.ENEMIES[eid]) || {};
      for (j = 0; j < enemyThemes.length; j++) {
        th = enemyThemes[j];
        if (!isEnemySkinUnlocked(eid, th.id)) {
          var eEntry = { kind: 'enemy', entityId: eid, entityName: eInfo.name || eid, skinId: th.id, skinName: th.name };
          if (collectorIds[eid]) collectorPool.push(eEntry);
          else extraPool.push(eEntry);
        }
      }
    }

    var pool = collectorPool.length > 0 ? collectorPool : extraPool;
    if (pool.length === 0) return null;
    return pool[Math.floor(rng() * pool.length) % pool.length];
  }

  function rollGacha(mode, rngFn) {
    var d = get();
    var g = _syncGachaState();
    var gCfg = (NS.Config && NS.Config.GACHA_CONFIG) || { singleCoinCost: 150, multiCoinCost: 680, multiCount: 5, pityLimit: 5, dailyFreeLimit: 1, duplicateSkinShards: 10 };
    var rng = typeof rngFn === 'function' ? rngFn : Math.random;
    var count = 1;

    if (mode === 'free') {
      if ((g.freeUsed || 0) >= gCfg.dailyFreeLimit) return { ok: false, reason: 'FREE_USED' };
      g.freeUsed = (g.freeUsed || 0) + 1;
    } else if (mode === 'ad') {
      count = 1;
    } else if (mode === 'coin_1') {
      if ((d.totalCoins || 0) < gCfg.singleCoinCost) {
        return { ok: false, reason: 'NO_COINS', need: gCfg.singleCoinCost - (d.totalCoins || 0), cost: gCfg.singleCoinCost };
      }
      d.totalCoins -= gCfg.singleCoinCost;
    } else if (mode === 'coin_5') {
      count = gCfg.multiCount || 5;
      if ((d.totalCoins || 0) < gCfg.multiCoinCost) {
        return { ok: false, reason: 'NO_COINS', need: gCfg.multiCoinCost - (d.totalCoins || 0), cost: gCfg.multiCoinCost };
      }
      d.totalCoins -= gCfg.multiCoinCost;
    } else {
      return { ok: false, reason: 'INVALID_MODE' };
    }

    var items = [];
    var hasJackpot = false;
    for (var i = 0; i < count; i++) {
      g.totalPulls = (g.totalPulls || 0) + 1;
      g.pityCounter = (g.pityCounter || 0) + 1;
      var isPity = g.pityCounter >= gCfg.pityLimit;
      var roll = rng();

      if (isPity || roll < 0.16) {
        g.pityCounter = 0;
        hasJackpot = true;
        var picked = _pickUnownedGachaSkin(rng);
        if (picked) {
          var b = _skinBucket(picked.kind).bucket;
          b.unlocked[picked.entityId + ':' + picked.skinId] = true;
          if (!b.equipped[picked.entityId] || b.equipped[picked.entityId] === 'default') {
            b.equipped[picked.entityId] = picked.skinId;
          }
          items.push({
            type: 'skin',
            capsule: 'gold',
            isPity: isPity,
            kind: picked.kind,
            entityId: picked.entityId,
            skinId: picked.skinId,
            title: picked.entityName + '·' + picked.skinName,
            desc: '永久皮肤' + (isPity ? '(保底)' : '')
          });
        } else {
          var dupShards = gCfg.duplicateSkinShards || 10;
          d.skinShards = (d.skinShards || 0) + dupShards;
          items.push({
            type: 'shards',
            capsule: 'gold',
            duplicateConvert: true,
            amount: dupShards,
            title: '重复皮肤转碎片 ×' + dupShards,
            desc: '全皮肤已齐自动翻倍'
          });
        }
      } else if (roll < 0.60) {
        var shardAmt = 3 + Math.floor(rng() * 4);
        d.skinShards = (d.skinShards || 0) + shardAmt;
        items.push({
          type: 'shards',
          capsule: 'purple',
          amount: shardAmt,
          title: '皮肤碎片 ×' + shardAmt,
          desc: '积攒兑换心仪外观'
        });
      } else if (roll < 0.85) {
        d.totalIngredients = (d.totalIngredients || 0) + 4;
        d.totalCoins = (d.totalCoins || 0) + 80;
        items.push({
          type: 'growth',
          capsule: 'purple',
          ingredients: 4,
          coins: 80,
          title: '食材×4 + 金币×80',
          desc: '厨神育成礼包'
        });
      } else {
        d.summonTickets = (d.summonTickets || 0) + 1;
        d.trialSkinTickets = (d.trialSkinTickets || 0) + 1;
        items.push({
          type: 'ticket',
          capsule: 'purple',
          tickets: 1,
          trialTickets: 1,
          title: '召唤券×1 + 试穿券×1',
          desc: '战备补给礼包'
        });
      }
    }

    save({ reason: 'gacha_' + mode });
    return {
      ok: true,
      mode: mode,
      items: items,
      hasJackpot: hasJackpot,
      pityCounter: g.pityCounter,
      untilPity: Math.max(1, gCfg.pityLimit - g.pityCounter)
    };
  }

  function isTutorialV14Pending() {
    var d = get();
    var t = d.tutorialV14 || {};
    return !t.completed && !t.skipped;
  }

  function setTutorialV14State(patch) {
    var d = get();
    d.tutorialV14 = Object.assign({ completed: false, skipped: false, step: 0 }, d.tutorialV14 || {}, patch || {});
    save({ reason: 'tutorial_v14' });
    return d.tutorialV14;
  }

  function resetTutorialV14() {
    return setTutorialV14State({ completed: false, skipped: false, step: 0 });
  }

  function sanitizeChefName(raw) {
    var s = String(raw || '').replace(/[\r\n\t<>\\/"'`]/g, '').trim();
    if (!s) return '';
    var out = '';
    var weight = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var w = s.charCodeAt(i) > 127 ? 2 : 1;
      if (weight + w > 16) break;
      out += ch;
      weight += w;
    }
    return out.trim();
  }

  function getPlayerName() {
    var d = get();
    return d.playerName || '';
  }

  function setPlayerName(raw) {
    var cleaned = sanitizeChefName(raw);
    if (!cleaned) return { ok: false, reason: 'EMPTY' };
    var d = get();
    d.playerName = cleaned;
    d.hasNamedChef = true;
    save({ reason: 'player_name' });
    return { ok: true, name: cleaned };
  }

  function getRandomChefName(exclude) {
    var pool = (NS.Config && NS.Config.RANDOM_CHEF_NAMES) || ['深夜干饭王'];
    var filtered = pool.filter(function (n) { return n !== exclude; });
    var arr = filtered.length > 0 ? filtered : pool;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function formatCompactDmg(n) {
    var v = Math.round(Number(n) || 0);
    if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(v);
  }

  function pickNextPraiseTheme(summary, rngFn) {
    var d = get();
    var themes = (NS.Config && NS.Config.PRAISE_THEMES) || [];
    if (themes.length === 0) {
      return { id: 0, name: '守夜大捷', effectType: 'confetti_gold', accentColor: '#FACC15', subTag: '守夜成功', text: '夜宵安稳如山！' };
    }
    var recent = Array.isArray(d.lastPraiseThemeIds) ? d.lastPraiseThemeIds : [];
    var candidates = [];
    for (var i = 0; i < themes.length; i++) {
      if (recent.indexOf(themes[i].id) === -1) candidates.push(themes[i]);
    }
    if (candidates.length === 0) candidates = themes;
    var rng = typeof rngFn === 'function' ? rngFn : Math.random;
    var picked = candidates[Math.floor(rng() * candidates.length)] || themes[0];

    var nextRecent = [picked.id].concat(recent.filter(function (id) { return id !== picked.id; })).slice(0, 5);
    d.lastPraiseThemeIds = nextRecent;
    save({ reason: 'praise_theme' });

    var playerName = (d.playerName && d.playerName.trim()) ? d.playerName.trim() : '夜宵守护者';
    var mvpId = (summary && summary.mvpFoodId) || 'food_01';
    var mvpCfg = (NS.Config && NS.Config.FOODS && NS.Config.FOODS[mvpId]) || {};
    var mvpName = mvpCfg.name || '汉堡队长';
    var mvpDmg = 0;
    if (summary && summary.damageByFood && summary.damageByFood[mvpId]) {
      mvpDmg = summary.damageByFood[mvpId];
    } else if (summary && summary.dpsBreakdown && summary.dpsBreakdown[0]) {
      mvpDmg = summary.dpsBreakdown[0].dmg || 0;
    }
    var combo = Math.max(1, (summary && summary.maxCombo) || 0);
    var snacks = (summary && typeof summary.intactSnacks === 'number') ? summary.intactSnacks : 5;

    var text = picked.template
      .replace(/\{name\}/g, playerName)
      .replace(/\{mvp\}/g, mvpName)
      .replace(/\{dmg\}/g, formatCompactDmg(mvpDmg))
      .replace(/\{combo\}/g, String(combo))
      .replace(/\{snacks\}/g, String(snacks));

    return {
      id: picked.id,
      name: picked.name,
      effectType: picked.effectType,
      accentColor: picked.accentColor,
      subTag: picked.subTag,
      text: text
    };
  }

  function getHomeBgTheme() {
    var d = get();
    return (d.settings && d.settings.homeBgTheme) || 'auto';
  }

  function setHomeBgTheme(themeId) {
    var d = get();
    if (!d.settings) d.settings = {};
    var list = (NS.Config && NS.Config.HOME_BG_THEMES) || [];
    var valid = list.some(function (it) { return it.id === themeId; });
    d.settings.homeBgTheme = valid ? themeId : 'auto';
    save({ reason: 'home_bg_theme' });
    return d.settings.homeBgTheme;
  }

  function cycleHomeBgTheme() {
    var list = (NS.Config && NS.Config.HOME_BG_THEMES) || [{ id: 'auto', name: '随章节联动' }];
    var cur = getHomeBgTheme();
    var idx = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === cur) { idx = i; break; }
    }
    var next = list[(idx + 1) % list.length];
    setHomeBgTheme(next.id);
    return next;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    BACKUP_KEY: BACKUP_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    get: get,
    load: load,
    save: save,
    reset: reset,
    exportSnapshot: exportSnapshot,
    mergeRemoteSave: mergeRemoteSave,
    getTotalStars: getTotalStars,
    getChapterStars: getChapterStars,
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
    recordLevelFail: recordLevelFail,
    getLevelFailStreak: getLevelFailStreak,
    getWinStreakBonusPct: getWinStreakBonusPct,
    getNextHeroUnlockHint: getNextHeroUnlockHint,
    getDailyQuestState: getDailyQuestState,
    recordDailyQuestProgress: recordDailyQuestProgress,
    claimDailyQuest: claimDailyQuest,
    claimDailyQuestChest: claimDailyQuestChest,
    hasClaimableDailyQuest: hasClaimableDailyQuest,
    getDefeatDiagnosis: getDefeatDiagnosis,
    claimShortcutGuideReward: claimShortcutGuideReward,
    unlockAllForDebug: unlockAllForDebug,
    getRedDots: getRedDots,
    getHomeRedDots: getHomeRedDots,
    claimAddMiniProgramTip: claimAddMiniProgramTip,
    claimStarChest: claimStarChest,
    getFoodMetaLevel: getFoodMetaLevel,
    getMetaCritDmgBonus: getMetaCritDmgBonus,
    upgradeFoodMeta: upgradeFoodMeta,
    isRunDoubled: isRunDoubled,
    markRunDoubled: markRunDoubled,
    recordBattleFoodStats: recordBattleFoodStats,
    recordLevelDpsEntry: recordLevelDpsEntry,
    recordBattleStats: recordBattleStats,
    getLevelDpsHistory: getLevelDpsHistory,
    getTopDpsFoods: getTopDpsFoods,
    getFoodDpsRanking: getFoodDpsRanking,
    getTalentLevel: getTalentLevel,
    getTalentBonuses: getTalentBonuses,
    upgradeTalent: upgradeTalent,
    claimShopDailyFree: claimShopDailyFree,
    recordAdWatchProgress: recordAdWatchProgress,
    exchangeSkinShards: exchangeSkinShards,
    isFoodSkinUnlocked: isFoodSkinUnlocked,
    isEnemySkinUnlocked: isEnemySkinUnlocked,
    getEquippedFoodSkin: getEquippedFoodSkin,
    getEquippedEnemySkin: getEquippedEnemySkin,
    getSkinAdProgress: getSkinAdProgress,
    equipFoodSkin: equipFoodSkin,
    equipEnemySkin: equipEnemySkin,
    advanceSkinAdUnlock: advanceSkinAdUnlock,
    buySkinWithShards: buySkinWithShards,
    unlockSkinWithShards: buySkinWithShards,
    unlockSkinByIap: unlockSkinByIap,
    getEnemyRosterKeys: getEnemyRosterKeys,
    getNextZeigarnikGoal: getNextZeigarnikGoal,
    getGachaState: getGachaState,
    rollGacha: rollGacha,
    isTutorialV14Pending: isTutorialV14Pending,
    setTutorialV14State: setTutorialV14State,
    resetTutorialV14: resetTutorialV14,
    sanitizeChefName: sanitizeChefName,
    getPlayerName: getPlayerName,
    setPlayerName: setPlayerName,
    getRandomChefName: getRandomChefName,
    pickNextPraiseTheme: pickNextPraiseTheme,
    getHomeBgTheme: getHomeBgTheme,
    setHomeBgTheme: setHomeBgTheme,
    cycleHomeBgTheme: cycleHomeBgTheme,
    isMemoryFallback: isMemoryFallback
  };
});
