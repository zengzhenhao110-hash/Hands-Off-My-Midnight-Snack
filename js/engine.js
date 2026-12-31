(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Engine = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS) {
  'use strict';

  var Config = NS.Config;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function distSq(x1, y1, x2, y2) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    return dx * dx + dy * dy;
  }

  function getQualityMode() {
    return (NS.Storage && NS.Storage.get().settings.quality) || 'high';
  }

  function computeLaneLength(wps) {
    if (!wps || wps.length < 2) return 836;
    var sum = 0;
    for (var i = 1; i < wps.length; i++) {
      sum += Math.hypot(wps[i].x - wps[i - 1].x, wps[i].y - wps[i - 1].y);
    }
    return Math.max(100, sum);
  }

  function getCellCenter(row, col) {
    var g = Config.GRID;
    return {
      x: g.START_X + col * (g.CELL_W + g.GAP_X) + g.CELL_W * 0.5,
      y: g.START_Y + row * (g.CELL_H + g.GAP_Y) + g.CELL_H * 0.5
    };
  }

  function getCellRect(row, col) {
    var g = Config.GRID;
    return {
      x: g.START_X + col * (g.CELL_W + g.GAP_X),
      y: g.START_Y + row * (g.CELL_H + g.GAP_Y),
      w: g.CELL_W,
      h: g.CELL_H
    };
  }

  function BattleEngine(levelId, options) {
    this.options = options || {};
    this.rng = this.options.rng || Math.random;
    this.callbacks = this.options.callbacks || {};
    this.mode = this.options.mode || 'campaign'; // 'campaign' | 'endless' | 'daily'
    this.initLevel(levelId || 1);
  }

  BattleEngine.prototype.emit = function (name, payload, meta) {
    if (this.callbacks && typeof this.callbacks[name] === 'function') {
      this.callbacks[name](payload, meta);
    }
  };

  BattleEngine.prototype.initLevel = function (levelId) {
    var levelCfg;
    if (this.mode === 'daily') {
      levelCfg = this.options.dailyCfg || Config.getDailyChallengeConfig();
    } else if (this.mode === 'endless') {
      levelCfg = {
        id: 999,
        chapter: 5,
        name: '无尽守夜模式',
        hint: '波次无限递增，守住你的夜宵！',
        openSlots: 12,
        hpScale: 1.2,
        hasBoss: false,
        roguelikeThreshold: 22,
        winText: '无尽守夜记录刷新！',
        failAdvice: '多利用套餐羁绊和5级合成突破更高波次！',
        waves: []
      };
    } else {
      levelCfg = Config.getLevelConfig(levelId);
    }

    this.levelCfg = levelCfg;
    this.levelId = levelCfg.id;
    this.chapter = levelCfg.chapter || 1;
    this.phase = 'PLAYING';
    this.paused = false;
    this.elapsed = 0;
    this.passiveGoldTimer = 0;

    this.decorAtkBonus = typeof this.options.decorAtkBonus === 'number'
      ? this.options.decorAtkBonus
      : (NS.Storage ? NS.Storage.getGlobalDecorAtkBonus() : 0);
    this.metaCritDmgBonus = typeof this.options.metaCritDmgBonus === 'number'
      ? this.options.metaCritDmgBonus
      : (NS.Storage && NS.Storage.getMetaCritDmgBonus ? NS.Storage.getMetaCritDmgBonus() : 0);
    var tBonuses = this.options.talentBonuses || (NS.Storage && NS.Storage.getTalentBonuses ? NS.Storage.getTalentBonuses() : { startGold: 0, atkBonus: 0, extraSlots: 0 });
    this.talentAtkBonus = tBonuses.atkBonus || 0;

    var storeFoods = NS.Storage ? NS.Storage.get().unlockedFoods : null;
    this.summonPool = (this.options.unlockedFoods || storeFoods || Config.STARTER_POOL).slice();
    if (this.summonPool.length === 0) this.summonPool = Config.STARTER_POOL.slice();

    var baseStartGold = (levelCfg && typeof levelCfg.startGold === 'number')
      ? levelCfg.startGold
      : (this.mode === 'endless' ? 80 : (this.mode === 'daily' ? 100 : (this.levelId <= 2 ? 60 : 90)));
    this.gold = baseStartGold + (tBonuses.startGold || 0);
    this.focusedEnemyUid = null;
    this.hazardTelegraphs = [];
    this.railDriftCd = 0;
    this.rgGoldRefreshCount = 0;
    this.chefAidBonusGold = 0;
    this.brokenPropsCount = 0;
    this.summonCount = 0;
    this.runId = 'run_' + Date.now() + '_' + Math.floor(this.rng() * 1000000);
    this.totalGoldEarned = 0;
    this.kills = 0;
    this.bossKills = 0;
    this.mergeCount = 0;
    this.wokHeiCount = 0;
    this.maxLevelReached = 1;
    this.reviveCount = 0;
    this.trialUsed = false;
    this.lv5BoostUsed = false;
    this.roguelikeRound = 0;
    this.lastBossHpPct = 0;
    this.damageByFood = {};
    this.killsByFood = {};
    this.highestLvByFood = {};
    this.endlessAffix = null;

    this.wokHei = 0;
    this.wokHeiTimer = 0;
    this.spatulaMaxCd = 60;
    this.spatulaCd = 0;
    this.spatulaAnim = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.timeScale = 1.0;
    this.koFocus = null;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.shakeMaxDur = 0.25;
    this.synergyPulseTimer = 0;

    this.combo = 0;
    this.comboTimer = 0;
    this.comboBounce = 0;
    this.maxCombo = 0;
    this.bossWarning = null;
    this.waveGuideTimer = 0;
    this.speechBubbles = [];
    this.skillSpeechCooldown = 0;

    this.noMatchStreak = 0;
    this.nextRoguelikeKills = levelCfg.roguelikeThreshold || 25;
    this.bossRoguelikeTriggered = false;
    this.roguelikeChoices = null;
    this.roguelikeRefreshes = 0;
    this.roguelikeTakeAllUsed = false;
    this.pickedCards = [];
    this.attackBuffStacks = 0;

    this.buffs = {
      teamAtkBonus: 0,
      teamAspdBonus: 0,
      critChanceBonus: 0,
      critDmgBonus: 0,
      bossDmgBonus: 0,
      teamBurnDps: 0,
      burnBonusPct: 0,
      burnDurationBonus: 0,
      slowBonusPct: 0,
      slowDurationBonus: 0,
      freezeChanceBonus: 0,
      summonDiscount: 0,
      goldGainBonus: 0,
      mergeRefund: 0,
      spatulaCdReduce: 0,
      flameWidthBonus: 0,
      flameDurBonus: 0,
      extraMinions: 0,
      milkteaLaser: false,
      evoFriesRain: false,
      evoMilkteaNova: false,
      evoBurgerWhirl: false,
      evoOysterTwin: false,
      evoChiliSea: false,
      pizzaSizeBonus: 0,
      pizzaBounceBonus: 0,
      flameNova: false,
      frostShatterBonus: 0,
      minionBoostPct: 0,
      minionStunBonus: 0,
      critExecutePct: 0
    };
    this.teamHasteTimer = 0;

    this.cells = [];
    this.endlessRotation = 0;
    this.terrain = Config.getLevelTerrainVariant
      ? Config.getLevelTerrainVariant(this.levelId, this.mode, 0)
      : (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
    var terrain = this.terrain;
    var slotList = (terrain && terrain.slots) ? terrain.slots : [];
    var openSlots = Math.min(slotList.length, (levelCfg.openSlots || 8) + (tBonuses.extraSlots || 0));
    var sliderCellIdx = -1;
    for (var idx = 0; idx < slotList.length; idx++) {
      var sl = slotList[idx];
      var isSliderSlot = !!sl.isSlider;
      if (isSliderSlot) sliderCellIdx = idx;
      this.cells.push({
        index: idx,
        row: sl.row,
        col: sl.col,
        buffType: sl.buffType || null,
        isSlider: isSliderSlot,
        railAspdBonus: isSliderSlot ? 0.15 : 0,
        unlocked: isSliderSlot ? true : (idx < openSlots),
        plateLevel: 0,
        unit: null
      });
    }
    this.sliderRail = null;
    if (terrain && terrain.sliderRail && terrain.sliderRail.nodes && terrain.sliderRail.nodes.length >= 2) {
      var rNodes = [];
      for (var rn = 0; rn < terrain.sliderRail.nodes.length; rn++) {
        rNodes.push([terrain.sliderRail.nodes[rn][0], terrain.sliderRail.nodes[rn][1]]);
      }
      var actIdx = Math.max(0, Math.min(rNodes.length - 1, terrain.sliderRail.activeIndex || 0));
      if (sliderCellIdx < 0) {
        sliderCellIdx = this.cells.length;
        this.cells.push({
          index: sliderCellIdx,
          row: rNodes[actIdx][0],
          col: rNodes[actIdx][1],
          buffType: null,
          isSlider: true,
          railAspdBonus: 0.15,
          unlocked: true,
          plateLevel: 0,
          unit: null
        });
      }
      this.sliderRail = {
        orientation: terrain.sliderRail.orientation || 'h',
        nodes: rNodes,
        activeIndex: actIdx,
        cellIndex: sliderCellIdx,
        aspdBonus: 0.15
      };
    }

    var snackNames = ['汉堡拼盘', '寿司碟', '薯条盒', '奶茶杯', '饺子碗'];
    this.snacks = [];
    for (var s = 0; s < 5; s++) {
      this.snacks.push({
        index: s,
        name: snackNames[s],
        state: 'intact',
        x: 165 + s * 105,
        y: Config.LAYOUT.SNACK_LINE_Y + 34,
        returnFromX: 0,
        returnFromY: 0,
        returnT: 0
      });
    }

    this.enemies = [];
    this.minions = [];
    this.flameBeams = [];
    this.laserBeams = [];
    this.poisonZones = [];
    this.burnZones = [];
    this.focusedPropUid = null;
    this.allPropsCleared = false;
    this.allPropsBonusAwarded = false;
    this.waveWarningBubble = null;
    this.projectiles = [];
    this.effects = [];
    this.debris = [];
    this.particles = [];
    this.floatingTexts = [];
    this.fleeingEnemies = [];
    this.banners = [];
    this.nextUid = 1;
    this.bonusShardsEarned = 0;

    this.breakableProps = [];
    var obsList = (terrain && terrain.obstacles) ? terrain.obstacles : [];
    for (var obIdx = 0; obIdx < obsList.length; obIdx++) {
      var ob = obsList[obIdx];
      if (ob && (ob.breakable || ob.type === 'breakable_egg' || ob.type === 'breakable_ice_cube' || ob.type === 'breakable_spice_jar' || ob.type === 'breakable_vault')) {
        this.breakableProps.push({
          uid: this.nextUid++,
          type: ob.type || 'breakable_egg',
          x: ob.x,
          y: ob.y,
          w: ob.w || 72,
          h: ob.h || 72,
          row: ob.row,
          col: ob.col,
          buffType: ob.buffType || (ob.type === 'breakable_vault' ? 'crit' : 'atk'),
          hp: ob.hp || (ob.type === 'breakable_vault' ? 200 : 120),
          maxHp: ob.maxHp || (ob.type === 'breakable_vault' ? 200 : 120),
          bountyGold: ob.bountyGold || (ob.type === 'breakable_vault' ? 160 : 80),
          hitFlash: 0,
          shakeTimer: 0,
          broken: false
        });
      }
    }
    this.initialBreakableCount = this.breakableProps.length;

    this.activeSynergies = [];
    this.synergyLinks = [];
    this.announcedSynergies = {};

    this.waveIndex = 0;
    this.waveTimer = 0;
    this.waveQueue = [];
    this.waveTotalEnemies = 1;
    this.waveDefeatedEnemies = 0;
    this.allWavesSpawned = false;
    this._setupWave(0);

    if (levelCfg.presetBoard && levelCfg.presetBoard.length) {
      for (var p = 0; p < levelCfg.presetBoard.length; p++) {
        var item = levelCfg.presetBoard[p];
        var cellIdx = typeof item.slotIdx === 'number' ? item.slotIdx : -1;
        if (cellIdx < 0) {
          for (var ci = 0; ci < this.cells.length; ci++) {
            if (this.cells[ci].row === item.row && this.cells[ci].col === item.col) {
              cellIdx = ci;
              break;
            }
          }
        }
        if (cellIdx >= 0) this._placeUnit(cellIdx, item.id, item.level || 1, false);
      }
    } else if (this.mode === 'endless') {
      this._placeUnit(0, 'food_01', 1, false);
      this._placeUnit(1, 'food_02', 1, false);
    } else {
      this._placeUnit(0, 'food_01', 1, false);
    }
    this.recomputeSynergies(true);

    this.tutorial = {
      active: this.mode === 'campaign' && levelCfg.id <= 3,
      mode: levelCfg.tutorialMode || null,
      step: levelCfg.id === 1 ? 'wait_summon' : (levelCfg.id === 2 ? 'wait_merge' : (levelCfg.id === 3 ? 'wait_roguelike' : null)),
      done: false
    };

    var tutV14Active = Boolean(this.mode === 'campaign' && levelCfg.id === 1 && (this.options.forceTutorialV14 || this.options.tutorialV14Pending));
    this.tutorialV14 = {
      active: tutV14Active,
      completed: false,
      skipped: false,
      stepIndex: 0,
      step: tutV14Active ? 'drag_to_buff' : null,
      dragFromIdx: 3,
      dragToIdx: 4,
      synergyAutoTimer: 0
    };

    if (this.mode === 'endless') {
      this.pushBanner('无尽守夜开始！坚持更多波次！', '#8B5CF6', 2.4);
    } else if (this.mode === 'daily') {
      this.pushBanner(levelCfg.name + ' 开始！', '#EC4899', 2.4);
    } else if (levelCfg.id === 1) {
      this.pushBanner('守住 5 份夜宵 = ★★★ · 全丢光判负可复活', '#F59E0B', 2.4);
    } else if (levelCfg.id === 2) {
      this.pushBanner('发现同款美食，快试试合成！', '#F59E0B', 2.2);
    } else if (levelCfg.hasBoss) {
      this.pushBanner('警报：章节首领正在靠近！', '#EF4444', 2.4);
    }

    if (this.mode === 'campaign') {
      var failStreak = typeof this.options.failStreak === 'number'
        ? this.options.failStreak
        : (NS.Storage && NS.Storage.getLevelFailStreak ? NS.Storage.getLevelFailStreak(levelCfg.id) : 0);
      if (failStreak >= 2) {
        this.chefAidBonusGold = 120;
        this.gold += 120;
        this.pushBanner('👨‍🍳 大厨暖心援助：开局赠送 +120 启动金币！', '#FACC15', 3.2);
      }
    }
  };

  var SKILL_CAST_LABELS = {
    food_01: '全队加速!',
    food_02: '急速连射!',
    food_03: '珍珠破甲!',
    food_04: '包子军团!',
    food_05: '烈焰清场!',
    food_06: '冰封风暴!',
    food_07: '飞盘风暴!',
    food_08: '影分身斩!',
    food_09: '齐射狂潮!',
    food_10: '拉面横扫!',
    food_11: '甜心治愈!',
    food_12: '榴莲核爆!',
    food_13: '虾兵冲锋!',
    food_14: '铁板回旋!',
    food_15: '烈火三签!',
    food_16: '秘制毒阵!',
    food_17: '冰晶折射!',
    food_18: '破甲激光!'
  };

  BattleEngine.prototype.getUnitSkillMaxCd = function (cell, unit) {
    var foodId = (unit && unit.id) || 'food_01';
    var cfg = Config.FOODS[foodId] || Config.FOODS.food_01;
    var baseCd = cfg.skillCd || 12;
    var tankNear = Boolean(cell && cfg.culinaryRole === 'staple_tank' && this.isCellNearPath(cell.row, cell.col));
    return Math.max(0.1, tankNear ? baseCd * 0.85 : baseCd);
  };

  BattleEngine.prototype.getUnitSkillChargeRatio = function (unit) {
    if (!unit) return 0;
    var cfg = Config.FOODS[unit.id] || Config.FOODS.food_01;
    var maxCd = Math.max(0.1, unit.skillMaxCd || cfg.skillCd || 12);
    return Math.max(0, Math.min(1, 1 - Math.max(0, unit.skillTimer || 0) / maxCd));
  };

  BattleEngine.prototype._placeUnit = function (cellIdx, foodId, level, withAnim) {
    var cell = this.cells[cellIdx];
    if (!cell || !cell.unlocked) return null;
    var cfg = Config.FOODS[foodId] || Config.FOODS.food_01;
    var initMaxCd = this.getUnitSkillMaxCd(cell, { id: foodId });
    var unit = {
      uid: this.nextUid++,
      id: foodId,
      level: level || 1,
      hp: cfg.hp * (level || 1),
      maxHp: cfg.hp * (level || 1),
      atkTimer: 0.25,
      skillMaxCd: initMaxCd,
      skillTimer: initMaxCd * 0.5,
      skillChargeRatio: 0.5,
      skillCastFlash: 0,
      rapidFireTimer: 0,
      idlePhase: this.rng() * Math.PI * 2,
      spawnAnim: withAnim ? 0.45 : 0,
      mergeAnim: 0,
      mergeFrom: null,
      attackAnim: 0,
      attackDur: 0.34,
      aimAngle: -Math.PI * 0.5,
      attackSide: 1,
      pendingShot: null,
      muzzleFlash: 0,
      stunTimer: 0,
      webTimer: 0,
      cakeAtkBonus: 0,
      cakeAspdBonus: 0,
      synergyAspdBonus: 0,
      synergyCritChance: 0,
      synergyCritDmg: 0,
      synergyMeltRatio: 0,
      synergyPierceBonus: 0,
      synergyRegenPct: 0,
      synergyKillGold: 0
    };
    cell.unit = unit;
    if (unit.level > this.maxLevelReached) this.maxLevelReached = unit.level;
    if (!this.highestLvByFood[foodId] || unit.level > this.highestLvByFood[foodId]) {
      this.highestLvByFood[foodId] = unit.level;
    }
    if (withAnim && this.isCellNearPath(cell.row, cell.col)) {
      var uPos = getCellCenter(cell.row, cell.col);
      if (cfg.culinaryRole === 'staple_tank') this.addFloatingText(uPos.x, uPos.y - 34, '🛡️ 饱腹拦截生效!', '#FBBF24', 20);
      else if (cfg.culinaryRole === 'wok_melee') this.addFloatingText(uPos.x, uPos.y - 34, '🔥 锅气余温+35%!', '#FB923C', 20);
    }
    return unit;
  };

  BattleEngine.prototype._generateEndlessWave = function (idx) {
    var pool = [
      'rat', 'ant', 'cockroach', 'fly', 'cat', 'spider', 'beetle', 'bat', 'hedgehog', 'crow', 'snail', 'mosquito',
      'gecko', 'pigeon', 'stray_dog', 'moth', 'frog', 'crab_thief', 'squirrel', 'weasel', 'slime_oil', 'seagull', 'centipede', 'hamster_roll'
    ];
    var bosses = Config.BOSS_CODEX_KEYS;
    var isBoss = (idx + 1) % 5 === 0;
    var extraElite = idx >= 2 ? Math.floor(idx / 2) : 0;
    var spawns = [
      { type: pool[idx % pool.length], count: 7 + Math.min(14, idx * 2), interval: Math.max(0.30, 0.82 - idx * 0.05) },
      { type: pool[(idx + 3) % pool.length], count: 5 + Math.min(12, idx), interval: Math.max(0.42, 0.70 - idx * 0.03) }
    ];
    if (extraElite > 0) {
      spawns.push({ type: idx % 2 === 0 ? 'cat' : 'elite_rat', count: Math.min(5, extraElite + 1), interval: 0.9 });
    }
    if (isBoss) {
      var bId = bosses[Math.floor(idx / 5) % bosses.length];
      spawns.unshift({ type: bId, count: 1, cols: [1] });
    }
    return { delay: idx === 0 ? 1.0 : 2.2, isBossWave: isBoss, spawns: spawns };
  };

  BattleEngine.prototype._setupWave = function (idx) {
    var w;
    if (this.mode === 'endless') {
      this.waveIndex = idx;
      var rot = Math.floor(idx / 5);
      if (rot !== this.endlessRotation && Config.getLevelTerrainVariant) {
        this.endlessRotation = rot;
        this.chapter = (rot % 8) + 1;
        this.terrain = Config.getLevelTerrainVariant((rot * 2) + 1, 'endless', rot);
        var newSlots = (this.terrain && this.terrain.slots) || [];
        for (var si = 0; si < this.cells.length && si < newSlots.length; si++) {
          this.cells[si].row = newSlots[si].row;
          this.cells[si].col = newSlots[si].col;
          this.cells[si].buffType = newSlots[si].buffType || null;
        }
        if (NS.RenderArt && typeof NS.RenderArt.invalidateStageCache === 'function') {
          NS.RenderArt.invalidateStageCache();
        }
        var affixes = Config.ENDLESS_AFFIXES || [];
        if (affixes.length > 0) {
          this.endlessAffix = affixes[rot % affixes.length];
          this.pushBanner('🌙 场景轮换：' + this.terrain.name + ' · ' + this.endlessAffix.name, '#818CF8', 2.4);
        } else {
          this.pushBanner('🌙 场景轮换：' + this.terrain.name + '！', '#818CF8', 2.2);
        }
      }
      w = this._generateEndlessWave(idx);
    } else {
      var waves = this.levelCfg.waves;
      if (idx >= waves.length) {
        this.allWavesSpawned = true;
        return;
      }
      this.waveIndex = idx;
      w = waves[idx];
    }

    this.waveTimer = w.delay || 1.0;
    this.waveQueue = [];
    var tAcc = 0;
    for (var i = 0; i < w.spawns.length; i++) {
      var grp = w.spawns[i];
      var interval = grp.interval || 1.0;
      for (var c = 0; c < grp.count; c++) {
        var col = grp.cols && grp.cols.length
          ? grp.cols[Math.floor(this.rng() * grp.cols.length)]
          : Math.floor(this.rng() * Config.GRID.COLS);
        this.waveQueue.push({ time: tAcc, type: grp.type, col: col });
        tAcc += interval;
      }
    }
    this.waveQueue.sort(function (a, b) { return a.time - b.time; });
    this.waveTotalEnemies = Math.max(1, this.waveQueue.length);
    this.waveDefeatedEnemies = 0;
    this.waveSpawnElapsed = 0;
    this.waveGuideTimer = 2.8;
    var wLabel = '🐭 第' + (this.waveIndex + 1) + '波来袭';
    var wColor = '#FACC15';
    var hasFly = false, hasFast = false, hasArmor = false;
    var primaryEnemyType = (w.spawns && w.spawns[0] && w.spawns[0].type) || 'rat';
    var bossEnemyType = null;
    for (var wi2 = 0; wi2 < w.spawns.length; wi2++) {
      var eCfgW = Config.ENEMIES[w.spawns[wi2].type];
      if (!eCfgW) continue;
      if (eCfgW.isBoss && !bossEnemyType) bossEnemyType = w.spawns[wi2].type;
      if (eCfgW.flying) hasFly = true;
      if ((eCfgW.speed || 0) >= 85) hasFast = true;
      if ((eCfgW.shield || 0) > 0 || eCfgW.id === 'beetle' || eCfgW.id === 'snail') hasArmor = true;
    }
    if (bossEnemyType) primaryEnemyType = bossEnemyType;
    if (w.isBossWave) { wLabel = '👑 首领降临'; wColor = '#EF4444'; }
    else if (hasFly) { wLabel = '🦇 飞行群来袭'; wColor = '#38BDF8'; }
    else if (hasFast) { wLabel = '⚡ 极速冲锋'; wColor = '#FB923C'; }
    else if (hasArmor) { wLabel = '🛡️ 高盾重甲'; wColor = '#A855F7'; }
    var gateCoords = [];
    var gateSeen = {};
    var tLanesW = (this.terrain && this.terrain.pathCells && this.terrain.lanesCoords) ? this.terrain.lanesCoords : null;
    if (tLanesW) {
      for (var gl = 0; gl < tLanesW.length; gl++) {
        var g0 = tLanesW[gl][0];
        var gk = g0[0] + ',' + g0[1];
        if (!gateSeen[gk]) { gateSeen[gk] = true; gateCoords.push(g0); }
      }
    } else if (this.terrain && this.terrain.lanes) {
      for (var gl2 = 0; gl2 < this.terrain.lanes.length; gl2++) {
        var wp0 = this.terrain.lanes[gl2][0];
        if (!wp0) continue;
        var gCol = Math.max(0, Math.min(Config.GRID.COLS - 1, Math.round((wp0.x - Config.GRID.START_X - Config.GRID.CELL_W * 0.5) / Config.GRID.CELL_W)));
        var gKey = '0,' + gCol;
        if (!gateSeen[gKey]) { gateSeen[gKey] = true; gateCoords.push([0, gCol]); }
      }
    }
    this.waveWarningBubble = { timer: 2.8, maxTimer: 2.8, label: wLabel, color: wColor, enemyType: primaryEnemyType, gates: gateCoords.length ? gateCoords : [[0, 0]] };

    if (w.isBossWave) {
      var bossType = null;
      for (var bi = 0; bi < w.spawns.length; bi++) {
        var bCand = Config.ENEMIES[w.spawns[bi].type];
        if (bCand && bCand.isBoss) { bossType = bCand; break; }
      }
      this.bossWarning = {
        active: true,
        timer: 1.2,
        maxTimer: 1.2,
        bossId: bossType ? bossType.id : 'boss_rat',
        bossName: bossType ? bossType.name : '章节首领'
      };
      this.waveTimer = Math.max(this.waveTimer, 1.2);
      this.emit('bossWarn');
    }
  };

  BattleEngine.prototype.getBoardUnits = function () {
    var list = [];
    for (var i = 0; i < this.cells.length; i++) {
      if (this.cells[i].unit) list.push({ cell: this.cells[i], unit: this.cells[i].unit });
    }
    return list;
  };

  BattleEngine.prototype.getUnlockedEmptyCells = function () {
    var list = [];
    for (var i = 0; i < this.cells.length; i++) {
      if (this.cells[i].unlocked && !this.cells[i].unit) list.push(this.cells[i]);
    }
    return list;
  };

  BattleEngine.prototype.getSummonCost = function () {
    var base = Config.getSummonCostByCount
      ? Config.getSummonCostByCount(this.summonCount, this.levelId, this.mode)
      : Math.min(160, 50 + (this.summonCount || 0) * 15);
    var disc = Math.min(0.35, this.buffs.summonDiscount || 0);
    var finalCost = Math.round(base * (1 - disc));
    if (this.summonCount > 0) return Math.max(55, finalCost);
    return Math.max(10, finalCost);
  };

  BattleEngine.prototype.canSummon = function () {
    return this.phase === 'PLAYING' && this.getUnlockedEmptyCells().length > 0 && this.gold >= this.getSummonCost();
  };

  BattleEngine.prototype.summon = function (forcedFoodId, preferredCellIdx) {
    if (this.phase !== 'PLAYING') return { ok: false, reason: 'NOT_PLAYING' };
    var empties = this.getUnlockedEmptyCells();
    if (empties.length === 0) {
      this.addFloatingText(375, 690, '阵地已满，先合成腾位置！', '#F59E0B', 26);
      return { ok: false, reason: 'FULL' };
    }
    var cost = this.getSummonCost();
    if (this.gold < cost) return { ok: false, reason: 'NO_GOLD', need: cost - this.gold };

    var pool = this.summonPool;
    var chosenId = forcedFoodId || null;

    if (!chosenId) {
      var boardUnits = this.getBoardUnits();
      var lv1Ids = [];
      var buffLv1Ids = [];
      var mergeableIds = [];
      for (var i = 0; i < boardUnits.length; i++) {
        var u = boardUnits[i].unit;
        if (u.level < 5) {
          if (mergeableIds.indexOf(u.id) === -1) mergeableIds.push(u.id);
          if (u.level === 1 && lv1Ids.indexOf(u.id) === -1) lv1Ids.push(u.id);
          if (u.level === 1 && boardUnits[i].cell && boardUnits[i].cell.buffType && buffLv1Ids.indexOf(u.id) === -1) {
            buffLv1Ids.push(u.id);
          }
        }
      }
      if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'summon_food' && lv1Ids.length > 0) {
        chosenId = buffLv1Ids.length > 0 ? buffLv1Ids[0] : lv1Ids[0];
      } else if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'merge_drag' && this.getMergeablePairs().length === 0 && lv1Ids.length > 0) {
        chosenId = buffLv1Ids.length > 0 ? buffLv1Ids[0] : lv1Ids[0];
      } else if (this.noMatchStreak >= 3 && (lv1Ids.length > 0 || mergeableIds.length > 0)) {
        var pityPool = lv1Ids.length > 0 ? lv1Ids : mergeableIds;
        chosenId = pityPool[Math.floor(this.rng() * pityPool.length)];
      } else {
        chosenId = pool[Math.floor(this.rng() * pool.length)];
      }
    }

    var hasLv1Match = false;
    var currentUnits = this.getBoardUnits();
    for (var j = 0; j < currentUnits.length; j++) {
      if (currentUnits[j].unit.id === chosenId && currentUnits[j].unit.level === 1) {
        hasLv1Match = true;
        break;
      }
    }
    this.noMatchStreak = hasLv1Match ? 0 : (this.noMatchStreak + 1);

    this.gold -= cost;
    this.summonCount += 1;
    var targetCell = null;
    if (typeof preferredCellIdx === 'number' && this.cells[preferredCellIdx] && this.cells[preferredCellIdx].unlocked && !this.cells[preferredCellIdx].unit) {
      targetCell = this.cells[preferredCellIdx];
    } else {
      targetCell = empties[Math.floor(this.rng() * empties.length)];
    }
    var newUnit = this._placeUnit(targetCell.index, chosenId, 1, true);
    var pos = getCellCenter(targetCell.row, targetCell.col);
    this.effects.push({ type: 'dust_ring', x: pos.x, y: pos.y + 24, timer: 0.35, maxTimer: 0.35 });
    this._spawnParticles(pos.x, pos.y + 24, '#F1F5F9', 8, 110, false);
    this.addFloatingText(pos.x, pos.y - 34, '+' + Config.FOODS[chosenId].shortName, '#FEF08A', 26);

    if (this.tutorial.active && this.tutorial.step === 'wait_summon') {
      this.tutorial.done = true;
      this.tutorial.step = null;
      this.emit('tutorialComplete', 'lv1');
    }
    if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'summon_food') {
      this.tutorialV14.stepIndex = 2;
      this.tutorialV14.step = 'merge_drag';
      if (this.getMergeablePairs().length === 0 && this.getUnlockedEmptyCells().length > 0) {
        this.gold = Math.max(this.gold, this.getSummonCost());
      }
      this.emit('tutorialV14Step', { step: 'merge_drag', stepIndex: 2 });
    }

    this.recomputeSynergies(false);
    this.emit('summon', { foodId: chosenId, cellIndex: targetCell.index });
    return { ok: true, unit: newUnit, cellIndex: targetCell.index, cost: cost, guaranteed: this.noMatchStreak === 0 && hasLv1Match };
  };

  BattleEngine.prototype.summonAtCell = function (cellIdx, forcedFoodId) {
    var cell = (typeof cellIdx === 'number') ? this.cells[cellIdx] : null;
    if (!cell) return { ok: false, reason: 'INVALID_CELL' };
    if (!cell.unlocked) return { ok: false, reason: 'LOCKED' };
    if (cell.unit) return { ok: false, reason: 'OCCUPIED' };
    var res = this.summon(forcedFoodId, cellIdx);
    if (res.ok) {
      cell.summonBounce = 0.18;
      var pos = getCellCenter(cell.row, cell.col);
      this.addFloatingText(pos.x, pos.y - 62, '上菜！', '#4ADE80', 22);
    } else if (res.reason === 'NO_GOLD') {
      cell.shakeTimer = 0.24;
    }
    return res;
  };

  BattleEngine.prototype.getMergeablePairs = function () {
    var byKey = {};
    for (var i = 0; i < this.cells.length; i++) {
      var u = this.cells[i].unit;
      if (!u || u.level >= 5) continue;
      var k = u.id + '_' + u.level;
      if (!byKey[k]) byKey[k] = [];
      byKey[k].push(i);
    }
    var pairs = [];
    Object.keys(byKey).forEach(function (k) {
      var arr = byKey[k];
      for (var p = 0; p + 1 < arr.length; p += 2) {
        pairs.push({ from: arr[p + 1], to: arr[p], level: parseInt(k.split('_')[1], 10) });
      }
    });
    pairs.sort(function (a, b) { return b.level - a.level; });
    return pairs;
  };

  BattleEngine.prototype.isCellMergeable = function (cellIdx) {
    var unit = this.cells[cellIdx] && this.cells[cellIdx].unit;
    if (!unit || unit.level >= 5) return false;
    for (var i = 0; i < this.cells.length; i++) {
      if (i === cellIdx) continue;
      var other = this.cells[i].unit;
      if (other && other.id === unit.id && other.level === unit.level) return true;
    }
    return false;
  };

  BattleEngine.prototype._executeMerge = function (fromIdx, toIdx, opts) {
    var fromCell = this.cells[fromIdx];
    var toCell = this.cells[toIdx];
    if (!fromCell || !toCell || !fromCell.unit || !toCell.unit) return false;
    var a = fromCell.unit;
    var b = toCell.unit;
    if (a.id !== b.id || a.level !== b.level || b.level >= 5) return false;

    b.level += 1;
    b.hp = Config.FOODS[b.id].hp * b.level;
    b.maxHp = b.hp;
    b.mergeFrom = getCellCenter(fromCell.row, fromCell.col);
    b.mergeAnim = 0.50;
    fromCell.unit = null;

    this.mergeCount += 1;
    if (b.level > this.maxLevelReached) this.maxLevelReached = b.level;
    if (!this.highestLvByFood[b.id] || b.level > this.highestLvByFood[b.id]) {
      this.highestLvByFood[b.id] = b.level;
    }

    var pos = getCellCenter(toCell.row, toCell.col);
    var cfg = Config.FOODS[b.id] || Config.FOODS.food_01;
    this.addFloatingText(pos.x, pos.y - 45, '合成Lv.' + b.level + ' 火力×2!', '#FFE047', 32);
    this.effects.push({
      type: 'merge_burst', x: pos.x, y: pos.y, timer: 0.50, maxTimer: 0.50,
      color: b.level >= 5 ? '#F59E0B' : '#FDE047'
    });
    this._spawnParticles(pos.x, pos.y, '#FACC15', b.level >= 5 ? 24 : 12, b.level >= 5 ? 210 : 150, true);

    if (cfg.lines && cfg.lines.length > 0) {
      this.addSpeechBubble(pos.x, pos.y - 48, cfg.lines[Math.floor(this.rng() * cfg.lines.length)], 1.5);
    }

    if (b.level === 3) {
      this.pushBanner('⚡ 觉醒！形态进化！', '#A855F7', 2.2);
    } else if (b.level >= 5) {
      var formName = (cfg.forms && cfg.forms[4]) || cfg.name;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.065);
      this.triggerShake(0.32, 9);
      this.pushBanner('✨ 满级诞生！' + formName + '降临 ✨', '#FACC15', 2.5);
      this._spawnParticles(375, 420, '#FDE047', 26, 220);
      this.emit('lv5Merge', { foodId: b.id, formName: formName });
    }

    var manualBonus = (opts && opts.manual) ? 20 : 0;
    if (manualBonus > 0) {
      this.gold += manualBonus;
      this.totalGoldEarned += manualBonus;
      this.addFloatingText(pos.x, pos.y - 76, '✨ 手动合成 +' + manualBonus + '币!', '#34D399', 24, false, 'gold');
      this.emit('coin');
    }
    if (this.buffs.mergeRefund > 0) {
      this.gold += this.buffs.mergeRefund;
      this.totalGoldEarned += this.buffs.mergeRefund;
      this.addFloatingText(pos.x, pos.y - 102, '+' + this.buffs.mergeRefund + '金币', '#34D399', 22, false, 'gold');
      this.emit('coin');
    }

    this.addWokHei(15);
    if (this.tutorial.active && this.tutorial.step === 'wait_merge') {
      this.tutorial.done = true;
      this.tutorial.step = null;
      this.emit('tutorialComplete', 'lv2');
    }
    if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'merge_drag') {
      this.tutorialV14.stepIndex = 3;
      this.tutorialV14.step = 'synergy_hint';
      this.tutorialV14.synergyAutoTimer = 2.5;
      this.emit('tutorialV14Step', { step: 'synergy_hint', stepIndex: 3 });
    }

    this.emit('merge', { foodId: b.id, level: b.level, cellIndex: toIdx, manual: Boolean(manualBonus) });
    return true;
  };

  BattleEngine.prototype.mergeAll = function () {
    if (this.phase !== 'PLAYING') return 0;
    var count = 0;
    var guard = 0;
    while (guard++ < 20) {
      var pairs = this.getMergeablePairs();
      if (pairs.length === 0) break;
      if (this._executeMerge(pairs[0].from, pairs[0].to, { manual: false })) count++;
      else break;
    }
    if (count > 0) this.recomputeSynergies(false);
    return count;
  };

  BattleEngine.prototype.tryDropUnit = function (fromIdx, toIdx) {
    if (this.phase !== 'PLAYING') return { ok: false, action: 'bounce' };
    if (fromIdx === toIdx) return { ok: false, action: 'none' };
    var fromCell = this.cells[fromIdx];
    var toCell = this.cells[toIdx];
    if (!fromCell || !fromCell.unit || !toCell || !toCell.unlocked) return { ok: false, action: 'bounce' };

    if (toCell.unit && toCell.unit.id === fromCell.unit.id && toCell.unit.level === fromCell.unit.level && toCell.unit.level < 5) {
      this._executeMerge(fromIdx, toIdx, { manual: true });
      this.recomputeSynergies(false);
      return { ok: true, action: 'merge', level: toCell.unit.level };
    }

    var temp = toCell.unit;
    toCell.unit = fromCell.unit;
    fromCell.unit = temp;
    if (this.hazardTelegraphs && this.hazardTelegraphs.length > 0 && toCell.unit) {
      for (var hti = this.hazardTelegraphs.length - 1; hti >= 0; hti--) {
        var ht = this.hazardTelegraphs[hti];
        if (ht.cellIdx === fromIdx && ht.unitUid === toCell.unit.uid) {
          this.hazardTelegraphs.splice(hti, 1);
          toCell.unit.dodgeFrenzyTimer = 4.0;
          var dPos = getCellCenter(toCell.row, toCell.col);
          this.addFloatingText(dPos.x, dPos.y - 42, '💨 极限闪避! +25%攻速', '#38BDF8', 22, true);
          this._spawnParticles(dPos.x, dPos.y, '#38BDF8', 8, 130, { additive: true, life: 0.28 });
          this.emit('unitDodge', { foodId: toCell.unit.id, kind: ht.kind });
        }
      }
    }
    toCell.unit.spawnAnim = 0.22;
    toCell.unit.skillMaxCd = this.getUnitSkillMaxCd(toCell, toCell.unit);
    toCell.unit.skillTimer = Math.min(toCell.unit.skillTimer || 0, toCell.unit.skillMaxCd);
    toCell.unit.skillChargeRatio = this.getUnitSkillChargeRatio(toCell.unit);
    if (fromCell.unit) {
      fromCell.unit.spawnAnim = 0.22;
      fromCell.unit.skillMaxCd = this.getUnitSkillMaxCd(fromCell, fromCell.unit);
      fromCell.unit.skillTimer = Math.min(fromCell.unit.skillTimer || 0, fromCell.unit.skillMaxCd);
      fromCell.unit.skillChargeRatio = this.getUnitSkillChargeRatio(fromCell.unit);
    }
    if (this.isCellNearPath(toCell.row, toCell.col)) {
      var toCfg = Config.FOODS[toCell.unit.id] || {};
      var toPos = getCellCenter(toCell.row, toCell.col);
      if (toCfg.culinaryRole === 'staple_tank') this.addFloatingText(toPos.x, toPos.y - 34, '🛡️ 饱腹拦截生效!', '#FBBF24', 20);
      else if (toCfg.culinaryRole === 'wok_melee') this.addFloatingText(toPos.x, toPos.y - 34, '🔥 锅气余温+35%!', '#FB923C', 20);
    }
    this.recomputeSynergies(false);
    if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'drag_to_buff' && toCell.buffType) {
      var buffPos = getCellCenter(toCell.row, toCell.col);
      var buffCfg = Config.FOODS[toCell.unit.id] || {};
      var buffRange = (buffCfg.range || 260) * (1 + (toCell.unit.level - 1) * 0.05);
      this.effects.push({ type: 'tutorial_range_flash', x: buffPos.x, y: buffPos.y, range: buffRange, timer: 0.75, maxTimer: 0.75 });
      this.addFloatingText(buffPos.x, buffPos.y - 44, '站对位置！伤害飙升！', '#FACC15', 24, true);
      this.tutorialV14.stepIndex = 1;
      this.tutorialV14.step = 'summon_food';
      this.emit('tutorialV14Step', { step: 'summon_food', stepIndex: 1 });
    }
    this.emit('swap', { from: fromIdx, to: toIdx });
    return { ok: true, action: 'swap' };
  };

  BattleEngine.prototype.isCellNearPath = function (row, col) {
    var terrain = this.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
    var pCells = terrain && terrain.pathCells;
    if (!pCells || pCells.length === 0) return false;
    var cPos = getCellCenter(row, col);
    for (var i = 0; i < pCells.length; i++) {
      var pPos = getCellCenter(pCells[i][0], pCells[i][1]);
      if (Math.hypot(pPos.x - cPos.x, pPos.y - cPos.y) <= 112) return true;
    }
    return false;
  };

  BattleEngine.prototype.getNearSynergyHint = function () {
    var activeIds = {};
    for (var a = 0; a < this.activeSynergies.length; a++) {
      activeIds[this.activeSynergies[a].id] = true;
    }
    var onBoard = {};
    for (var c = 0; c < this.cells.length; c++) {
      if (this.cells[c].unit) onBoard[this.cells[c].unit.id] = true;
    }
    for (var s = 0; s < Config.SYNERGIES.length; s++) {
      var syn = Config.SYNERGIES[s];
      if (activeIds[syn.id]) continue;
      var missing = [];
      for (var r = 0; r < syn.requires.length; r++) {
        if (!onBoard[syn.requires[r]]) missing.push(syn.requires[r]);
      }
      if (missing.length === 1) {
        var mCfg = Config.FOODS[missing[0]] || {};
        var mName = mCfg.shortName || mCfg.name || missing[0];
        return { syn: syn, missingId: missing[0], missingName: mName, text: '差' + mName + '凑' + syn.name };
      }
    }
    return null;
  };

  BattleEngine.prototype.recomputeSynergies = function (silent) {
    var cols = Config.GRID.COLS;
    var cells = this.cells;
    for (var i = 0; i < cells.length; i++) {
      var u = cells[i].unit;
      if (u) {
        u.cakeAtkBonus = 0;
        u.cakeAspdBonus = 0;
        u.synergyAspdBonus = 0;
        u.synergyCritChance = 0;
        u.synergyCritDmg = 0;
        u.synergyMeltRatio = 0;
        u.synergyPierceBonus = 0;
        u.synergyRegenPct = 0;
        u.synergyKillGold = 0;
      }
    }

    function areAdjacent(idxA, idxB) {
      var ca = cells[idxA], cb = cells[idxB];
      if (!ca || !cb) return false;
      return Math.abs(ca.row - cb.row) + Math.abs(ca.col - cb.col) === 1;
    }

    // Cake Princess aura (+15% atk/aspd to orthogonal neighbors)
    for (var k = 0; k < cells.length; k++) {
      if (cells[k].unit && cells[k].unit.id === 'food_11') {
        var bonus = 0.15 + (cells[k].unit.level - 1) * 0.03;
        for (var n = 0; n < cells.length; n++) {
          if (n !== k && cells[n].unit && areAdjacent(k, n)) {
            cells[n].unit.cakeAtkBonus += bonus;
            cells[n].unit.cakeAspdBonus += bonus;
          }
        }
      }
    }

    this.activeSynergies = [];
    this.synergyLinks = [];

    for (var s = 0; s < Config.SYNERGIES.length; s++) {
      var syn = Config.SYNERGIES[s];
      var matchingCells = [];
      for (var c = 0; c < cells.length; c++) {
        if (cells[c].unit && syn.requires.indexOf(cells[c].unit.id) !== -1) matchingCells.push(cells[c]);
      }
      if (matchingCells.length < syn.requires.length) continue;

      var visited = {};
      for (var startIdx = 0; startIdx < matchingCells.length; startIdx++) {
        if (visited[matchingCells[startIdx].index]) continue;
        var queue = [matchingCells[startIdx]];
        var comp = [];
        visited[matchingCells[startIdx].index] = true;
        while (queue.length > 0) {
          var cur = queue.shift();
          comp.push(cur);
          for (var nextIdx = 0; nextIdx < matchingCells.length; nextIdx++) {
            var cand = matchingCells[nextIdx];
            if (!visited[cand.index] && areAdjacent(cur.index, cand.index)) {
              visited[cand.index] = true;
              queue.push(cand);
            }
          }
        }

        var hasAll = true;
        for (var r = 0; r < syn.requires.length; r++) {
          var found = false;
          for (var m = 0; m < comp.length; m++) {
            if (comp[m].unit.id === syn.requires[r]) { found = true; break; }
          }
          if (!found) { hasAll = false; break; }
        }

        if (hasAll) {
          this.activeSynergies.push(syn);
          for (var x = 0; x < comp.length; x++) {
            var unit = comp[x].unit;
            if (syn.effects.aspdBonus) unit.synergyAspdBonus += syn.effects.aspdBonus;
            if (syn.effects.killGoldBonus) unit.synergyKillGold += syn.effects.killGoldBonus;
            if (syn.effects.meltTrueDmgRatio) unit.synergyMeltRatio += syn.effects.meltTrueDmgRatio;
            if (syn.effects.tankRegenPct) unit.synergyRegenPct += syn.effects.tankRegenPct;
            if (syn.effects.pierceBonus) unit.synergyPierceBonus += syn.effects.pierceBonus;
            if (syn.effects.critChanceBonus) unit.synergyCritChance += syn.effects.critChanceBonus;
            if (syn.effects.critDmgBonus) unit.synergyCritDmg += syn.effects.critDmgBonus;
            for (var y = x + 1; y < comp.length; y++) {
              if (areAdjacent(comp[x].index, comp[y].index)) {
                this.synergyLinks.push({ from: comp[x].index, to: comp[y].index, color: syn.color, name: syn.name });
              }
            }
          }
          if (!silent && !this.announcedSynergies[syn.id]) {
            this.announcedSynergies[syn.id] = true;
            this.synergyPulseTimer = 0.60;
            this.pushBanner('套餐羁绊【' + syn.name + '】激活！', syn.color, 2.3);
            this.emit('synergyBoom', syn);
          }
          break;
        }
      }
    }
  };

  BattleEngine.prototype.triggerShake = function (duration, intensity, dirX, dirY) {
    if (NS.Storage) {
      var st = NS.Storage.get().settings;
      if (!st.vibration || st.quality === 'low') return;
    }
    var dur = duration || 0.25;
    var mag = intensity || 6;
    if (mag >= this.shakeIntensity || this.shakeTimer <= 0) {
      this.shakeMaxDur = Math.max(0.05, dur);
      if (typeof dirX === 'number' && typeof dirY === 'number') {
        var len = Math.hypot(dirX, dirY);
        if (len > 0.001) {
          this.shakeDirX = dirX / len;
          this.shakeDirY = dirY / len;
        } else {
          this.shakeDirX = 0;
          this.shakeDirY = 1;
        }
      } else {
        this.shakeDirX = 0;
        this.shakeDirY = 1;
      }
    }
    this.shakeTimer = Math.max(this.shakeTimer, dur);
    this.shakeIntensity = Math.max(this.shakeIntensity, mag);
  };

  BattleEngine.prototype.addSpeechBubble = function (x, y, text, duration) {
    if (!text) return;
    var dur = Math.min(1.2, duration || 1.2);
    this.speechBubbles = [{
      x: clamp(x, 145, 605),
      y: clamp(y, 260, 910),
      text: text,
      timer: dur,
      maxTimer: dur
    }];
  };

  BattleEngine.prototype.addWokHei = function (amount) {
    if (this.wokHeiTimer > 0) return;
    this.wokHei = Math.min(100, this.wokHei + amount);
    if (this.wokHei >= 100) {
      this.wokHei = 0;
      this.wokHeiTimer = 10.0;
      this.wokHeiCount += 1;
      this.triggerShake(0.30, 7);
      this.pushBanner('🔥 锅气暴走 · 深夜放毒！攻速+80%', '#F97316', 2.4);
      this.emit('wokHei');
    }
  };

  BattleEngine.prototype.getSpatulaMaxCd = function () {
    return Math.max(15, this.spatulaMaxCd * (1 - this.buffs.spatulaCdReduce));
  };

  BattleEngine.prototype._pushEnemyBackAlongPath = function (enemy, dist) {
    if (!enemy) return;
    var rem = dist || 120;
    enemy.pathProgress = Math.max(0, (enemy.pathProgress || 0) - rem);
    var wps = enemy.waypoints;
    if (!wps || wps.length === 0) {
      enemy.y = Math.max(Config.LAYOUT.ESCAPE_Y + 8, enemy.y - rem);
      return;
    }
    var prevY = enemy.y;
    var idx = Math.max(0, Math.min(wps.length - 1, (enemy.wpIndex || 1) - 1));
    while (rem > 0 && idx >= 0) {
      var target = wps[idx];
      var dx = target.x - enemy.x;
      var dy = target.y - enemy.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d <= rem) {
        enemy.x = target.x;
        enemy.y = target.y;
        rem -= d;
        idx -= 1;
      } else if (d > 0.001) {
        enemy.x += (dx / d) * rem;
        enemy.y += (dy / d) * rem;
        rem = 0;
      } else {
        idx -= 1;
      }
    }
    enemy.wpIndex = Math.max(1, idx + 1);
    if (enemy.y >= prevY) {
      enemy.y = Math.max(Config.LAYOUT.ESCAPE_Y + 8, prevY - Math.min(dist * 0.5, 40));
    }
  };

  BattleEngine.prototype.triggerSpatula = function () {
    if (this.phase !== 'PLAYING' || this.spatulaCd > 0) return false;
    this.spatulaCd = this.getSpatulaMaxCd();
    this.spatulaAnim = 0.85;
    this.spatulaFlashTimer = 0.08;
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.065);
    this.triggerShake(0.32, 13, 0, 1);
    this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_spatula_slam', x: 375, y: 540, size: 360, additive: false, timer: 0.52, maxTimer: 0.52 });
    this._pushEffect({ type: 'impact_ring', x: 375, y: 540, color: '#F59E0B', radius: 290, timer: 0.42, maxTimer: 0.42 });
    this._pushEffect({ type: 'impact_ring', x: 375, y: 540, color: '#FEF08A', radius: 210, timer: 0.30, maxTimer: 0.30 });
    var interruptedCount = 0;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      this._pushEnemyBackAlongPath(e, 180);
      if (e.chargeTimer > 0) {
        e.chargeTimer = 0;
        e.chargeCd = e.isBoss ? 14.0 : 16.0;
        e.stunTimer = Math.max(e.stunTimer, 3.5);
        if (e.shield > 0) {
          e.shield = Math.round(e.shield * 0.55);
        } else {
          e.hp = Math.max(1, e.hp - Math.round(e.maxHp * 0.08));
        }
        this.gold += 60;
        this.totalGoldEarned += 60;
        interruptedCount++;
        this.addFloatingText(e.x, e.y - 44, '💥 完美打断! +60金', '#FEF08A', 28, true);
        this.emit('bossInterrupt', { enemyId: e.id, x: e.x, y: e.y });
      } else {
        e.stunTimer = Math.max(e.stunTimer, 2.2);
        this.addFloatingText(e.x, e.y - 18, '拍扁!', '#FACC15', 26, true);
      }
      e.flatTimer = 0.75;
      e.hitFlash = 0.14;
    }
    if (interruptedCount > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.095);
      this.pushBanner('💥 完美打断！眩晕3.5秒 +' + (interruptedCount * 60) + '赏金', '#FEF08A', 2.5);
    } else {
      this.pushBanner('🍳 大厨锅铲！全屏拍扁眩晕2.2秒', '#FBBF24', 2.0);
    }
    if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'spatula_clear') {
      this.tutorialV14.active = false;
      this.tutorialV14.completed = true;
      this.tutorialV14.stepIndex = 5;
      this.tutorialV14.step = null;
      if (this.tutorial) { this.tutorial.active = false; this.tutorial.done = true; this.tutorial.step = null; }
      this.pushBanner('🎓 新手厨神出师啦！', '#4ADE80', 2.4);
      this.emit('tutorialV14Complete', { completed: true });
    }
    this.emit('spatula');
    return true;
  };

  BattleEngine.prototype.getTutorialV14State = function () {
    return this.tutorialV14;
  };

  BattleEngine.prototype.ackTutorialSynergy = function () {
    if (!this.tutorialV14 || !this.tutorialV14.active || this.tutorialV14.step !== 'synergy_hint') return false;
    this.tutorialV14.stepIndex = 4;
    this.tutorialV14.step = 'spatula_clear';
    this.tutorialV14.synergyAutoTimer = 0;
    this.spatulaCd = 0;
    this.emit('tutorialV14Step', { step: 'spatula_clear', stepIndex: 4 });
    return true;
  };

  BattleEngine.prototype.skipTutorialV14 = function () {
    if (!this.tutorialV14) return false;
    this.tutorialV14.active = false;
    this.tutorialV14.skipped = true;
    this.tutorialV14.step = null;
    if (this.tutorial) { this.tutorial.active = false; this.tutorial.done = true; this.tutorial.step = null; }
    this.emit('tutorialV14Skip', { skipped: true });
    return true;
  };

  BattleEngine.prototype.spawnTrialDurian = function () {
    if (this.trialUsed) return false;
    var empties = this.getUnlockedEmptyCells();
    if (empties.length === 0) return false;
    this.trialUsed = true;
    var cell = empties[Math.floor(this.rng() * empties.length)];
    this._placeUnit(cell.index, 'food_12', 3, true);
    this.pushBanner('榴莲大炮 Lv.3 空降助战！', '#84CC16', 2.2);
    this.recomputeSynergies(true);
    return true;
  };

  BattleEngine.prototype.canOfferLv5Boost = function () {
    if (this.phase !== 'PLAYING' || this.lv5BoostUsed) return null;
    if (this.getUnlockedEmptyCells().length === 0 || this.gold >= this.getSummonCost()) return null;
    var units = this.getBoardUnits();
    for (var i = 0; i < units.length; i++) {
      if (units[i].unit.level === 4) return { foodId: units[i].unit.id };
    }
    return null;
  };

  BattleEngine.prototype.grantLv5Boost = function (forcedId) {
    if (this.lv5BoostUsed) return false;
    var offer = forcedId ? { foodId: forcedId } : this.canOfferLv5Boost();
    if (!offer) return false;
    var empties = this.getUnlockedEmptyCells();
    if (empties.length === 0) return false;
    this.lv5BoostUsed = true;
    var cell = empties[Math.floor(this.rng() * empties.length)];
    this._placeUnit(cell.index, offer.foodId, 4, true);
    this.pushBanner('🌟 免费补位！同款 Lv.4 美食空降！', '#FACC15', 2.2);
    this.recomputeSynergies(true);
    return true;
  };

  BattleEngine.prototype.reviveWithChef = function () {
    if (this.reviveCount >= 1) return false;
    this.reviveCount += 1;
    this.phase = 'PLAYING';
    var restored = 0;
    for (var i = 0; i < this.snacks.length && restored < 3; i++) {
      if (this.snacks[i].state === 'lost' || this.snacks[i].state === 'carried') {
        this.snacks[i].state = 'intact';
        restored++;
      }
    }
    this.spatulaAnim = 0.85;
    this.spatulaFlashTimer = 0.08;
    this.shakeTimer = 0.35;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j];
      e.carryingSnackIdx = -1;
      this._pushEnemyBackAlongPath(e, 260);
      e.stunTimer = 2.5;
      e.flatTimer = 0.65;
    }
    this.wokHeiTimer = Math.max(this.wokHeiTimer, 10.0);
    this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_spatula_slam', x: 375, y: 540, size: 360, additive: false, timer: 0.55, maxTimer: 0.55 });
    this._pushEffect({ type: 'impact_ring', x: 375, y: 540, color: '#F59E0B', radius: 300, timer: 0.44, maxTimer: 0.44 });
    this._pushEffect({ type: 'impact_ring', x: 375, y: 540, color: '#FEF08A', radius: 220, timer: 0.32, maxTimer: 0.32 });
    for (var hs = 0; hs < 3; hs++) {
      this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_heal_heart', x: 220 + hs * 155, y: 1030, size: 58, vy: -75, timer: 0.75, maxTimer: 0.75 });
    }
    this.pushBanner('👨‍🍳 大厨救场！恢复3份夜宵+10秒狂暴', '#10B981', 2.4);
    this.emit('revive');
    return true;
  };

  BattleEngine.prototype._drawRoguelikeCards = function () {
    var self = this;
    var boardIds = {};
    var boardMaxLv = {};
    var pickedIds = {};
    var bu = this.getBoardUnits();
    for (var b = 0; b < bu.length; b++) {
      var bId = bu[b].unit.id;
      boardIds[bId] = true;
      if (!boardMaxLv[bId] || bu[b].unit.level > boardMaxLv[bId]) boardMaxLv[bId] = bu[b].unit.level;
    }
    for (var pi = 0; pi < this.pickedCards.length; pi++) {
      if (this.pickedCards[pi] && this.pickedCards[pi].id) pickedIds[this.pickedCards[pi].id] = true;
    }

    var pool = Config.ROGUELIKE_POOL.filter(function (card) {
      if (card.isEvoCard && pickedIds[card.id]) return false;
      if (card.requiresFood && !boardIds[card.requiresFood]) {
        return false;
      }
      if (card.requiresMinLevel && card.requiresFood && (boardMaxLv[card.requiresFood] || 0) < card.requiresMinLevel) {
        return false;
      }
      if (card.requiresBurn) {
        if (self.buffs.teamBurnDps <= 0 && !boardIds.food_05) {
          return false;
        }
      }
      return true;
    });
    if (pool.length < 3) pool = Config.ROGUELIKE_POOL.filter(function (c) { return !c.isEvoCard; });

    // Round 2+ archetype affinity weight (2.5x for dominant board/picked archetype)
    var topArchetype = null;
    if (this.roguelikeRound >= 1) {
      var scores = { flame: 0, frost: 0, swarm: 0, crit: 0 };
      var archMap = {
        food_01: 'flame', food_05: 'flame',
        food_03: 'frost', food_06: 'frost',
        food_04: 'swarm', food_11: 'swarm',
        food_02: 'crit', food_07: 'crit', food_08: 'crit', food_12: 'crit'
      };
      for (var u = 0; u < bu.length; u++) {
        var ar = archMap[bu[u].unit.id];
        if (ar) scores[ar] += bu[u].unit.level;
      }
      for (var pc = 0; pc < this.pickedCards.length; pc++) {
        var pa = this.pickedCards[pc].archetype;
        if (pa && scores[pa] !== undefined) scores[pa] += 2;
      }
      var bestVal = 0;
      Object.keys(scores).forEach(function (ak) {
        if (scores[ak] > bestVal) { bestVal = scores[ak]; topArchetype = ak; }
      });
    }

    var picked = [];
    while (picked.length < 3 && pool.length > 0) {
      var totalW = 0;
      for (var wi = 0; wi < pool.length; wi++) {
        totalW += (topArchetype && pool[wi].archetype === topArchetype) ? 2.5 : 1.0;
      }
      var roll = this.rng() * totalW;
      var chosenIdx = 0;
      for (var ci = 0; ci < pool.length; ci++) {
        roll -= (topArchetype && pool[ci].archetype === topArchetype) ? 2.5 : 1.0;
        if (roll <= 0) { chosenIdx = ci; break; }
      }
      picked.push(pool.splice(chosenIdx, 1)[0]);
    }
    return picked;
  };

  BattleEngine.prototype.triggerRoguelike = function () {
    if (this.phase !== 'PLAYING') return false;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitStopTimer = 0;
    this.phase = 'ROGUELIKE';
    this.roguelikeRound += 1;
    this.roguelikeChoices = this._drawRoguelikeCards();
    this.emit('roguelikeOpen');
    return true;
  };

  BattleEngine.prototype.refreshRoguelike = function () {
    if (this.phase !== 'ROGUELIKE' || this.roguelikeRefreshes >= 2) return false;
    this.roguelikeRefreshes += 1;
    this.roguelikeChoices = this._drawRoguelikeCards();
    this.emit('roguelikeOpen');
    return true;
  };

  BattleEngine.prototype._applyRoguelikeCard = function (card) {
    if (!card) return;
    var factor = 1;
    if (card.isAttackBuff) {
      this.attackBuffStacks += 1;
      if (this.attackBuffStacks > 3) factor = 0.5;
    }
    var eff = card.effect || {};
    if (eff.teamAtkBonus) this.buffs.teamAtkBonus += eff.teamAtkBonus * factor;
    if (eff.teamAspdBonus) this.buffs.teamAspdBonus += eff.teamAspdBonus * factor;
    if (eff.critChanceBonus) this.buffs.critChanceBonus += eff.critChanceBonus * factor;
    if (eff.critDmgBonus) this.buffs.critDmgBonus += eff.critDmgBonus * factor;
    if (eff.bossDmgBonus) this.buffs.bossDmgBonus += eff.bossDmgBonus * factor;
    if (eff.teamBurnDps) this.buffs.teamBurnDps += eff.teamBurnDps * factor;
    if (eff.burnBonusPct) this.buffs.burnBonusPct += eff.burnBonusPct * factor;
    if (eff.burnDurationBonus) this.buffs.burnDurationBonus += eff.burnDurationBonus;
    if (eff.slowBonusPct) this.buffs.slowBonusPct += eff.slowBonusPct;
    if (eff.slowDurationBonus) this.buffs.slowDurationBonus += eff.slowDurationBonus;
    if (eff.freezeChanceBonus) this.buffs.freezeChanceBonus += eff.freezeChanceBonus;
    if (eff.summonDiscount) this.buffs.summonDiscount = Math.min(0.5, this.buffs.summonDiscount + eff.summonDiscount);
    if (eff.goldGainBonus) this.buffs.goldGainBonus += eff.goldGainBonus;
    if (eff.mergeRefund) this.buffs.mergeRefund += eff.mergeRefund;
    if (eff.instantGold) { this.gold += eff.instantGold; this.totalGoldEarned += eff.instantGold; }
    if (eff.spatulaCdReduce) this.buffs.spatulaCdReduce = Math.min(0.6, this.buffs.spatulaCdReduce + eff.spatulaCdReduce);
    if (eff.resetSpatula) this.spatulaCd = 0;
    if (eff.flameWidthBonus) this.buffs.flameWidthBonus += eff.flameWidthBonus;
    if (eff.flameDurBonus) this.buffs.flameDurBonus += eff.flameDurBonus;
    if (eff.extraMinions) this.buffs.extraMinions += eff.extraMinions;
    if (eff.milkteaLaser) this.buffs.milkteaLaser = true;
    if (eff.pizzaSizeBonus) this.buffs.pizzaSizeBonus += eff.pizzaSizeBonus;
    if (eff.pizzaBounceBonus) this.buffs.pizzaBounceBonus += eff.pizzaBounceBonus;
    if (eff.flameNova) this.buffs.flameNova = true;
    if (eff.frostShatterBonus) this.buffs.frostShatterBonus += eff.frostShatterBonus;
    if (eff.minionBoostPct) this.buffs.minionBoostPct += eff.minionBoostPct;
    if (eff.minionStunBonus) this.buffs.minionStunBonus += eff.minionStunBonus;
    if (eff.critExecutePct) this.buffs.critExecutePct += eff.critExecutePct;
    if (eff.evoFriesRain) this.buffs.evoFriesRain = true;
    if (eff.evoMilkteaNova) this.buffs.evoMilkteaNova = true;
    if (eff.evoBurgerWhirl) this.buffs.evoBurgerWhirl = true;
    if (eff.evoOysterTwin) this.buffs.evoOysterTwin = true;
    if (eff.evoChiliSea) this.buffs.evoChiliSea = true;
    if (eff.freeUpgradeOne) {
      var candidates = this.getBoardUnits().filter(function (item) { return item.unit.level < 5; });
      if (candidates.length > 0) {
        var pick = candidates[Math.floor(this.rng() * candidates.length)];
        pick.unit.level += 1;
        pick.unit.mergeAnim = 0.45;
        if (pick.unit.level > this.maxLevelReached) this.maxLevelReached = pick.unit.level;
        var pos = getCellCenter(pick.cell.row, pick.cell.col);
        this.addFloatingText(pos.x, pos.y - 40, '免费升至Lv.' + pick.unit.level + '!', '#F59E0B', 28);
      }
    }
    this.pickedCards.push({ id: card.id, category: card.category, archetype: card.archetype || 'general', name: card.name, diminished: factor < 1 });
  };

  BattleEngine.prototype.pickRoguelike = function (choiceIndex) {
    if (this.phase !== 'ROGUELIKE' || !this.roguelikeChoices) return false;
    var card = this.roguelikeChoices[choiceIndex];
    if (!card) return false;
    this._applyRoguelikeCard(card);
    this.roguelikeChoices = null;
    this.phase = 'PLAYING';
    this.pushBanner('获得流派：【' + card.name + '】', '#A855F7', 2.0);
    if (this.tutorial.active && this.tutorial.step === 'wait_roguelike') {
      this.tutorial.done = true;
      this.tutorial.step = null;
      this.pushBanner('已解锁 2倍速 与 大厨锅铲！', '#10B981', 2.5);
      this.emit('tutorialComplete', 'lv3');
    }
    this.emit('roguelikePick', card);
    return true;
  };

  BattleEngine.prototype.takeAllRoguelike = function () {
    if (this.phase !== 'ROGUELIKE' || !this.roguelikeChoices || this.roguelikeTakeAllUsed) return false;
    this.roguelikeTakeAllUsed = true;
    for (var i = 0; i < this.roguelikeChoices.length; i++) {
      this._applyRoguelikeCard(this.roguelikeChoices[i]);
    }
    this.roguelikeChoices = null;
    this.phase = 'PLAYING';
    this.pushBanner('传说福利：3张强化卡全员都要！', '#F59E0B', 2.4);
    if (this.tutorial.active && this.tutorial.step === 'wait_roguelike') {
      this.tutorial.done = true;
      this.tutorial.step = null;
      this.emit('tutorialComplete', 'lv3');
    }
    return true;
  };

  BattleEngine.prototype.hasLegendaryChoice = function () {
    if (!this.roguelikeChoices) return false;
    for (var i = 0; i < this.roguelikeChoices.length; i++) {
      if (this.roguelikeChoices[i].rarity === 'legendary') return true;
    }
    return false;
  };

  BattleEngine.prototype._spawnEnemy = function (typeId, col) {
    var cfg = Config.ENEMIES[typeId] || Config.ENEMIES.rat;
    var chScale = this.mode === 'endless'
      ? (2.3 * Math.pow(1.42, this.waveIndex))
      : (this.levelCfg.hpScale || 1.0);
    var waveScale = this.mode === 'endless' ? 1 : (1 + this.waveIndex * 0.12);
    var waveRamp = 1.0;
    if (this.mode === 'campaign') {
      if (this.levelId >= 11) {
        var rLate = [0.52, 0.72, 0.88, 1.00, 1.10];
        waveRamp = rLate[Math.min(rLate.length - 1, this.waveIndex)];
      } else if (this.levelId >= 4) {
        var r4 = [0.46, 0.72, 0.92, 1.10, 1.25];
        waveRamp = r4[Math.min(r4.length - 1, this.waveIndex)];
      } else if (this.levelId === 3) {
        var r3 = [0.80, 0.95, 1.05, 1.15, 1.25];
        waveRamp = r3[Math.min(r3.length - 1, this.waveIndex)];
      }
    }
    var hp;
    var shield;
    if (this.mode === 'endless') {
      hp = Math.round(cfg.hp * chScale);
      shield = cfg.shield ? Math.round(cfg.shield * chScale) : 0;
    } else if (this.mode === 'daily') {
      hp = Math.round(cfg.hp * (this.levelCfg.hpScale || 1.4) * waveScale);
      shield = cfg.shield ? Math.round(cfg.shield * (this.levelCfg.hpScale || 1.4) * waveScale) : 0;
    } else if (cfg.isBoss) {
      hp = cfg.hp;
      shield = cfg.shield || 0;
    } else {
      var normBase = this.levelId <= 3
        ? Config.getLevelNormalHp(this.levelId)
        : (this.levelId <= 10 ? Math.round(120 * chScale) : Math.round(150 * chScale));
      var mult = cfg.hpMult || (cfg.hp / 120);
      hp = Math.round(normBase * mult * waveScale * waveRamp);
      shield = cfg.shield ? Math.round(cfg.shield * chScale * waveScale * waveRamp) : 0;
    }
    var terrain = this.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
    var lanes = (terrain && terrain.lanes) ? terrain.lanes : null;
    var laneIdx = lanes && lanes.length ? (Math.abs(col || 0) % lanes.length) : 0;
    var wps = lanes ? lanes[laneIdx] : null;
    var spawnX = wps ? wps[0].x : Config.GRID.COL_CENTERS[clamp(col, 0, Config.GRID.COLS - 1)];
    var spawnY = wps ? Math.max(Config.LAYOUT.ENEMY_SPAWN_Y, wps[0].y - 12) : Config.LAYOUT.ENEMY_SPAWN_Y;

    if (typeId === 'crow' || typeId === 'boss_raccoon') {
      var stolen = Math.min(this.gold, typeId === 'boss_raccoon' ? 30 : 15);
      this.gold -= stolen;
      if (stolen > 0) this.addFloatingText(spawnX, spawnY + 20, '-' + stolen + '币被叼!', '#F87171', 24, false, 'gold');
    }
    if (NS.Storage) NS.Storage.markEnemySeen(cfg.id, cfg.isBoss);

    var speedScale = ((terrain && terrain.pathSpeedScale) ? terrain.pathSpeedScale : 1) * 1.15;
    if (this.mode === 'endless' && this.waveIndex >= 2) {
      speedScale *= (1 + Math.min(0.85, (this.waveIndex - 1) * 0.22));
    }
    var totalLaneDist = computeLaneLength(wps);
    var enemy = {
      uid: this.nextUid++,
      id: cfg.id,
      name: cfg.name,
      col: wps ? (wps[0].c || 0) : clamp(col, 0, Config.GRID.COLS - 1),
      laneIdx: laneIdx,
      x: spawnX + (this.rng() * 10 - 5),
      y: spawnY,
      waypoints: wps,
      wpIndex: 1,
      pathProgress: 0,
      totalLaneDist: totalLaneDist,
      pathRatio: 0,
      spawnPopTimer: 0.25,
      moveAngle: Math.PI * 0.5,
      hitKnockX: 0,
      hitKnockY: 0,
      inTunnel: false,
      tunnelExited: false,
      hp: Math.round(hp * (this.endlessAffix && this.endlessAffix.enemyHpBonus ? (1 + this.endlessAffix.enemyHpBonus) : 1)),
      maxHp: Math.round(hp * (this.endlessAffix && this.endlessAffix.enemyHpBonus ? (1 + this.endlessAffix.enemyHpBonus) : 1)),
      lagHp: Math.round(hp * (this.endlessAffix && this.endlessAffix.enemyHpBonus ? (1 + this.endlessAffix.enemyHpBonus) : 1)),
      shield: shield,
      maxShield: shield,
      speed: cfg.speed * speedScale * (this.endlessAffix && this.endlessAffix.enemySpeedBonus ? (1 + this.endlessAffix.enemySpeedBonus) : 1),
      gold: cfg.gold,
      radius: cfg.radius,
      flying: cfg.flying,
      isElite: cfg.isElite,
      isBoss: cfg.isBoss,
      carryingSnackIdx: -1,
      slowTimer: 0,
      slowPct: 0,
      freezeTimer: 0,
      stunTimer: 0,
      burnDps: 0,
      burnTimer: 0,
      burnStacks: 0,
      armorBreakTimer: 0,
      spiceVulnTimer: 0,
      warped: false,
      hitFlash: 0,
      hitSquash: 0,
      flatTimer: 0,
      enraged: false,
      abilityCd: 6.5,
      dashCd: 10.5,
      dashTimer: 0,
      chargeCd: cfg.isBoss ? 12.0 : (cfg.isElite ? 14.0 : 999),
      chargeTimer: 0,
      chargeMax: 2.2,
      dustCd: 0.35,
      moveVfxCd: 0.2,
      sweatCd: 0.3,
      biteCd: 0,
      elemVfxCd: 0,
      skinId: (NS.Storage && NS.Storage.getEquippedEnemySkin) ? NS.Storage.getEquippedEnemySkin(typeId) : 'default',
      walkPhase: this.rng() * Math.PI * 2
    };
    if (enemy.skinId && enemy.skinId !== 'default') {
      this.emit('enemySkinSfx', enemy.skinId);
    }
    if (enemy.isBoss) {
      this.lastBossHpPct = 100;
      this.triggerShake(0.35, 8);
      this.addSpeechBubble(enemy.x, enemy.y + 42, '本大王来抢夜宵啦！', 1.6);
      this.emit('bossActive');
    }

    this.enemies.push(enemy);
    return enemy;
  };

  BattleEngine.prototype._spawnParticles = function (x, y, color, count, speed, additiveOrOpts) {
    var q = getQualityMode();
    var isLow = q === 'low';
    var cap = isLow ? 45 : (q === 'medium' ? 60 : 110);
    if (this.particles.length >= cap) return;
    var opts = (additiveOrOpts && typeof additiveOrOpts === 'object') ? additiveOrOpts : null;
    var additive = opts ? Boolean(opts.additive) : Boolean(additiveOrOpts);
    var actualCount = isLow ? Math.max(1, Math.ceil(count * 0.4)) : (q === 'medium' ? Math.max(1, Math.ceil(count * 0.7)) : count);
    var baseAng = (opts && typeof opts.dirAngle === 'number') ? opts.dirAngle : null;
    var spread = (opts && typeof opts.spread === 'number') ? opts.spread : 1.1;
    var life = (opts && typeof opts.life === 'number') ? opts.life : null;
    var colors = (opts && Array.isArray(opts.colors)) ? opts.colors : null;
    var shape = (opts && opts.shape) || null;
    var szBase = (opts && typeof opts.size === 'number') ? opts.size : 4;
    for (var i = 0; i < actualCount && this.particles.length < cap; i++) {
      var ang = baseAng !== null ? (baseAng + (this.rng() - 0.5) * spread) : (this.rng() * Math.PI * 2);
      var sp = (0.45 + this.rng() * 0.55) * (speed || 100);
      var tLife = life !== null ? (life * (0.8 + this.rng() * 0.35)) : (0.35 + this.rng() * 0.25);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        size: szBase + this.rng() * (shape === 'star' ? 4 : 5),
        color: colors ? colors[i % colors.length] : color,
        additive: additive,
        shape: shape,
        timer: tLife,
        maxTimer: life !== null ? life * 1.15 : 0.55
      });
    }
  };

  BattleEngine.prototype._spawnDebris = function (x, y, count) {
    var q = getQualityMode();
    var n = q === 'low' ? 3 : Math.max(4, Math.min(8, count || 6));
    var colors = ['#FACC15', '#FB923C', '#E2E8F0', '#F59E0B'];
    for (var i = 0; i < n; i++) {
      if (this.debris.length >= 42) this.debris.shift();
      var ang = -Math.PI * 0.1 - this.rng() * Math.PI * 0.8 + (this.rng() - 0.5) * 0.8;
      var spd = 110 + this.rng() * 140;
      this.debris.push({
        x: x + (this.rng() - 0.5) * 16,
        y: y + (this.rng() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        gravity: 540,
        rot: this.rng() * Math.PI * 2,
        rotSpd: (this.rng() < 0.5 ? -1 : 1) * (5 + this.rng() * 6),
        size: 16 + this.rng() * 10,
        color: colors[i % colors.length],
        timer: 0.58 + this.rng() * 0.18,
        maxTimer: 0.76
      });
    }
    this.emit('debrisShatter');
  };

  BattleEngine.prototype._pushEffect = function (ef) {
    var q = getQualityMode();
    var cap = q === 'low' ? 20 : (q === 'medium' ? 44 : 68);
    if (this.effects.length >= cap) this.effects.shift();
    this.effects.push(ef);
  };

  BattleEngine.prototype._pushProjectile = function (proj) {
    if (this.projectiles.length >= 96) this.projectiles.shift();
    this.projectiles.push(proj);
  };

  BattleEngine.prototype.addFloatingText = function (x, y, text, color, size, isCrit, kind) {
    var q = getQualityMode();
    var ftCap = q === 'low' ? 16 : 36;
    if (kind === 'gold') {
      if (this.floatingTexts.length >= ftCap) this.floatingTexts.shift();
      this.floatingTexts.push({
        x: x,
        y: Math.min(y, 920),
        vx: 0,
        vy: -78,
        gravity: 40,
        text: text,
        color: color || '#FBBF24',
        size: size || 24,
        isCrit: false,
        kind: 'gold',
        age: 0,
        timer: 0.9,
        maxTimer: 0.9
      });
      return;
    }
    if (kind === 'skill') {
      if (this.floatingTexts.length >= ftCap) this.floatingTexts.shift();
      var skillNear = 0;
      for (var si = 0; si < this.floatingTexts.length; si++) {
        var sft = this.floatingTexts[si];
        if (sft.kind === 'skill' && distSq(sft.x, sft.y, x, y) < 60 * 60) skillNear++;
      }
      this.floatingTexts.push({
        x: x,
        y: Math.max(120, Math.min(y - skillNear * 24, 920)),
        vx: (this.rng() - 0.5) * 18,
        vy: -56,
        gravity: 16,
        text: text,
        color: color || '#FEF08A',
        size: size || 20,
        isCrit: false,
        kind: 'skill',
        age: 0,
        timer: 0.65,
        maxTimer: 0.65
      });
      return;
    }
    var nearCount = 0;
    var proxSq = 46 * 46;
    var numericDmg = !isCrit && /^\d+$/.test(String(text || '')) ? parseInt(text, 10) : 0;
    for (var i = 0; i < this.floatingTexts.length; i++) {
      var ft = this.floatingTexts[i];
      if (ft.kind !== 'gold' && distSq(ft.x, ft.y, x, y) < proxSq) {
        if (numericDmg > 0 && !ft.isCrit && ft.age < 0.10 && /^\d+$/.test(String(ft.text || ''))) {
          ft.text = String(parseInt(ft.text, 10) + numericDmg);
          ft.timer = Math.max(ft.timer, 0.55);
          return;
        }
        nearCount++;
      }
    }
    if (nearCount >= 3 && !isCrit) return;
    if (this.floatingTexts.length >= ftCap) {
      var dropped = false;
      for (var d = 0; d < this.floatingTexts.length; d++) {
        if (!this.floatingTexts[d].isCrit) {
          this.floatingTexts.splice(d, 1);
          dropped = true;
          break;
        }
      }
      if (!dropped) {
        if (!isCrit) return;
        this.floatingTexts.shift();
      }
    }

    var dir = this.rng() < 0.5 ? -1 : 1;
    this.floatingTexts.push({
      x: x + dir * (6 + nearCount * 8),
      y: Math.min(y - nearCount * 22, 930),
      vx: dir * (36 + this.rng() * 48),
      vy: isCrit ? -(195 + this.rng() * 40) : -(145 + this.rng() * 35),
      gravity: 420,
      text: text,
      color: color || '#FFFFFF',
      size: size || (isCrit ? 38 : 25),
      isCrit: Boolean(isCrit),
      kind: 'dmg',
      age: 0,
      timer: 0.55,
      maxTimer: 0.55
    });
  };

  BattleEngine.prototype.damageBreakableProp = function (prop, dmg, source) {
    if (!prop || prop.broken) return false;
    var dealt = Math.max(1, Math.round(dmg || 25));
    prop.hp = Math.max(0, prop.hp - dealt);
    prop.hitFlash = 0.07;
    prop.shakeTimer = 0.18;
    this._spawnParticles(prop.x, prop.y, '#FACC15', 4, 90, true);
    this.addFloatingText(prop.x, prop.y - 26, '-' + dealt, '#FEF08A', 22);
    if (prop.hp <= 0) {
      prop.broken = true;
      this.brokenPropsCount = (this.brokenPropsCount || 0) + 1;
      if (this.focusedPropUid === prop.uid) this.focusedPropUid = null;
      var bounty = prop.bountyGold || 80;
      var pType = prop.type || 'breakable_egg';
      this.triggerShake(0.18, 6, 0, -1);
      this._spawnDebris(prop.x, prop.y, 7);
      this._spawnParticles(prop.x, prop.y, pType === 'breakable_ice_cube' ? '#38BDF8' : (pType === 'breakable_spice_jar' ? '#EF4444' : '#FACC15'), 14, 150, true);
      this._pushEffect({ type: 'splash', x: prop.x, y: prop.y, radius: 75, timer: 0.32, maxTimer: 0.32 });

      var matchedCell = null;
      if (typeof prop.row === 'number' && typeof prop.col === 'number') {
        for (var ci = 0; ci < this.cells.length; ci++) {
          if (this.cells[ci].row === prop.row && this.cells[ci].col === prop.col) {
            matchedCell = this.cells[ci];
            break;
          }
        }
        if (matchedCell) {
          matchedCell.unlocked = true;
          if (!matchedCell.buffType && prop.buffType) matchedCell.buffType = prop.buffType;
        } else {
          matchedCell = {
            index: this.cells.length,
            row: prop.row,
            col: prop.col,
            buffType: prop.buffType || 'atk',
            unlocked: true,
            unit: null
          };
          this.cells.push(matchedCell);
        }
      }

      if (pType === 'breakable_ice_cube') {
        var foodPool = (this.unlockedFoods && this.unlockedFoods.length) ? this.unlockedFoods : ['food_01', 'food_02', 'food_03', 'food_04'];
        var pickFood = foodPool[Math.floor(this.rng() * foodPool.length)];
        var targetCell = (matchedCell && !matchedCell.unit) ? matchedCell : (this.getUnlockedEmptyCells()[0] || null);
        if (targetCell) {
          this._placeUnit(targetCell.index, pickFood, 2, true);
          this.recomputeSynergies(true);
        }
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_merge_ring', x: prop.x, y: prop.y, size: 120, additive: true, timer: 0.4, maxTimer: 0.4 });
        var fName = (Config.FOODS[pickFood] && Config.FOODS[pickFood].shortName) || '美食';
        this.addFloatingText(prop.x, prop.y - 44, '🧊 解冻Lv.2 ' + fName, '#7DD3FC', 26);
        this.pushBanner('🧊 冰封盒解冻！免费获得 Lv.2 【' + fName + '】', '#38BDF8', 2.4);
      } else if (pType === 'breakable_spice_jar') {
        var blastDmg = 95 + this.chapter * 20;
        var blastSq = 170 * 170;
        for (var se = 0; se < this.enemies.length; se++) {
          var sen = this.enemies[se];
          if (!sen._dead && distSq(sen.x, sen.y, prop.x, prop.y) <= blastSq) {
            sen.burnTimer = Math.max(sen.burnTimer || 0, 4.0);
            sen.burnDps = Math.max(sen.burnDps || 0, 18 + this.chapter * 4);
            this._damageEnemy(sen, blastDmg, { isBurn: true, isSplash: true, sourceFoodId: 'food_05' });
          }
        }
        if (this.burnZones && this.burnZones.length < 10) {
          this.burnZones.push({ x: prop.x, y: prop.y, radius: 130, dps: 28 + this.chapter * 8, sourceFoodId: 'food_05', timer: 5.0, maxTimer: 5.0, tickCd: 0.35 });
        }
        this._pushEffect({ type: 'splash', x: prop.x, y: prop.y, radius: 170, timer: 0.42, maxTimer: 0.42 });
        this.addFloatingText(prop.x, prop.y - 44, '🌶️ 爆辣炸裂!', '#FB923C', 28);
        this.pushBanner('🌶️ 爆辣油罐炸裂！烈焰灼烧 5 秒', '#EF4444', 2.4);
      } else if (pType === 'breakable_vault') {
        var vaultGold = prop.bountyGold || 160;
        this.gold += vaultGold;
        this.totalGoldEarned += vaultGold;
        if (matchedCell) matchedCell.buffType = prop.buffType || 'crit';
        this._spawnParticles(prop.x, prop.y, '#FDE047', 18, 190, true);
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_merge_ring', x: prop.x, y: prop.y, size: 132, additive: true, timer: 0.42, maxTimer: 0.42 });
        this.addFloatingText(prop.x, prop.y - 46, '💎 黄金宝箱 +' + vaultGold + '币!', '#FACC15', 30, true, 'gold');
        this.pushBanner('💎 轰开深夜黄金宝箱！+' + vaultGold + '币 + 黄金增益底座', '#FACC15', 2.6);
      } else {
        this.gold += bounty;
        this.totalGoldEarned += bounty;
        this.addFloatingText(prop.x, prop.y - 44, '+' + bounty + '币!', '#FACC15', 28, false, 'gold');
        this.pushBanner('🥚 敲碎赏金蛋盒！+' + bounty + '币 解锁强力餐盘', '#FACC15', 2.2);
      }

      if (NS.RenderArt && typeof NS.RenderArt.invalidateStageCache === 'function') NS.RenderArt.invalidateStageCache();
      this.emit('propBreak', { type: pType, bountyGold: (pType === 'breakable_egg' || pType === 'breakable_vault') ? bounty : 0, source: source || 'tap', x: prop.x, y: prop.y });

      if (this.initialBreakableCount > 0 && !this.allPropsCleared) {
        var allGone = true;
        for (var aci = 0; aci < this.breakableProps.length; aci++) {
          if (!this.breakableProps[aci].broken) { allGone = false; break; }
        }
        if (allGone) {
          this.allPropsCleared = true;
          this.allPropsBonusAwarded = true;
          this.gold += 120;
          this.totalGoldEarned += 120;
          this._spawnParticles(220, 420, '#FACC15', 16, 190, true);
          this._spawnParticles(530, 460, '#38BDF8', 16, 190, true);
          this._spawnParticles(375, 580, '#F472B6', 18, 210, true);
          this.pushBanner('🏆 道具全清！额外 +120 金币', '#FACC15', 2.8);
          this.emit('propAllClear');
        }
      }
      return true;
    }
    return false;
  };

  BattleEngine.prototype.getSliderRailNodeAt = function (wx, wy) {
    var rail = this.sliderRail;
    if (!rail || !rail.nodes || rail.nodes.length < 2) return -1;
    var bestIdx = -1;
    var bestD = 56;
    for (var i = 0; i < rail.nodes.length; i++) {
      var pt = getCellCenter(rail.nodes[i][0], rail.nodes[i][1]);
      var d = Math.hypot(wx - pt.x, wy - pt.y);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  BattleEngine.prototype.slideRailTo = function (nodeIdx) {
    var rail = this.sliderRail;
    if (!rail || !rail.nodes || nodeIdx < 0 || nodeIdx >= rail.nodes.length) return { ok: false };
    var cell = this.cells[rail.cellIndex];
    if (!cell) return { ok: false };
    if (rail.activeIndex === nodeIdx) return { ok: true, moved: false, row: cell.row, col: cell.col };
    var fromNode = rail.activeIndex;
    var target = rail.nodes[nodeIdx];
    cell.row = target[0];
    cell.col = target[1];
    rail.activeIndex = nodeIdx;
    var pt = getCellCenter(cell.row, cell.col);
    if (cell.unit) {
      cell.unit.mergeBounce = 0.24;
      var uCfg = Config.FOODS[cell.unit.id];
      if (uCfg && uCfg.skillCd) {
        var isStapleAdj = uCfg.classTag === 'staple' && this._isCellAdjacentToRoad(cell);
        cell.unit.skillMaxCd = uCfg.skillCd * (isStapleAdj ? 0.85 : 1.0);
      }
    }
    this.recomputeSynergies(false);
    this._spawnParticles(pt.x, pt.y, '#38BDF8', 7, 110, true);
    if (cell.unit && (this.railDriftCd || 0) <= 0) {
      this.railDriftCd = 3.0;
      cell.unit.driftReloadTimer = 2.5;
      this._spawnParticles(pt.x, pt.y, '#FACC15', 8, 130, { additive: true, life: 0.25 });
      this.addFloatingText(pt.x, pt.y - 36, '⚡ 漂移装填 +20%攻速!', '#FEF08A', 22, true);
    } else {
      this.addFloatingText(pt.x, pt.y - 36, '🛤️ 滑轨+15%速', '#7DD3FC', 20);
    }
    return { ok: true, moved: true, fromNode: fromNode, toNode: nodeIdx, row: cell.row, col: cell.col };
  };

  BattleEngine.prototype.tapEnemyAt = function (wx, wy) {
    if (this.phase !== 'PLAYING' || !this.enemies || this.enemies.length === 0) return { hit: false };
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e._dead || e.hp <= 0 || e.inTunnel) continue;
      var hitR = Math.max(48, (e.radius || 30) * 1.45);
      var d = Math.hypot(wx - e.x, wy - e.y);
      if (d <= hitR && d < bestD) { bestD = d; best = e; }
    }
    if (!best) return { hit: false };
    this.focusedPropUid = null;
    if (this.focusedEnemyUid === best.uid) {
      this.focusedEnemyUid = null;
      return { hit: true, focused: false, enemy: best };
    }
    this.focusedEnemyUid = best.uid;
    this.addFloatingText(best.x, best.y - best.radius - 28, '🎯 集火!', '#F87171', 22, true);
    this.emit('focusEnemy', { enemyId: best.id, isBoss: Boolean(best.isBoss), isElite: Boolean(best.isElite) });
    return { hit: true, focused: true, enemy: best };
  };

  BattleEngine.prototype.getPlateUpgradeCost = function (cellIdx) {
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unlocked) return null;
    var costs = [90, 180, 300];
    var lv = cell.plateLevel || 0;
    return lv < costs.length ? costs[lv] : null;
  };

  BattleEngine.prototype.upgradePlate = function (cellIdx) {
    if (this.phase !== 'PLAYING') return { ok: false, reason: 'PHASE' };
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unlocked) return { ok: false, reason: 'INVALID' };
    var cost = this.getPlateUpgradeCost(cellIdx);
    if (cost === null) return { ok: false, reason: 'MAX' };
    if (this.gold < cost) return { ok: false, reason: 'NO_GOLD', cost: cost };
    this.gold -= cost;
    cell.plateLevel = (cell.plateLevel || 0) + 1;
    cell.summonBounce = 0.24;
    var pos = getCellCenter(cell.row, cell.col);
    this._spawnParticles(pos.x, pos.y, '#FACC15', 10, 145, { additive: true, life: 0.30 });
    this.addFloatingText(pos.x, pos.y - 42, '⬆️ 强化' + cell.plateLevel + '阶 · 攻+' + (cell.plateLevel * 22) + '%', '#FEF08A', 22, true);
    this.emit('plateUpgrade', { cellIdx: cellIdx, plateLevel: cell.plateLevel, cost: cost });
    return { ok: true, plateLevel: cell.plateLevel, cost: cost };
  };

  BattleEngine.prototype.getRerollCost = function (cellIdx) {
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unit) return null;
    return 60;
  };

  BattleEngine.prototype.rerollUnit = function (cellIdx) {
    if (this.phase !== 'PLAYING') return { ok: false, reason: 'PHASE' };
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unit) return { ok: false, reason: 'NO_UNIT' };
    var cost = this.getRerollCost(cellIdx);
    if (this.gold < cost) return { ok: false, reason: 'NO_GOLD', cost: cost };
    var curId = cell.unit.id;
    var curLv = cell.unit.level || 1;
    var pool = (this.summonPool || Config.STARTER_POOL).filter(function (fid) { return fid !== curId; });
    if (pool.length === 0) return { ok: false, reason: 'NO_ALT' };
    var sameLvPartnerIds = [];
    for (var bi = 0; bi < this.cells.length; bi++) {
      var bc = this.cells[bi];
      if (bi !== cellIdx && bc.unit && bc.unit.level === curLv && bc.unit.id !== curId && pool.indexOf(bc.unit.id) !== -1) {
        if (sameLvPartnerIds.indexOf(bc.unit.id) === -1) sameLvPartnerIds.push(bc.unit.id);
      }
    }
    var nextId = (sameLvPartnerIds.length > 0 && this.rng() < 0.65)
      ? sameLvPartnerIds[Math.floor(this.rng() * sameLvPartnerIds.length)]
      : pool[Math.floor(this.rng() * pool.length)];
    this.gold -= cost;
    cell.unit = null;
    var newUnit = this._placeUnit(cell.index, nextId, curLv, true);
    cell.summonBounce = 0.24;
    var pos = getCellCenter(cell.row, cell.col);
    this._spawnParticles(pos.x, pos.y, '#38BDF8', 10, 135, { additive: true, life: 0.28 });
    this.addFloatingText(pos.x, pos.y - 38, '↻ ' + ((Config.FOODS[nextId] && Config.FOODS[nextId].shortName) || '重随') + ' Lv.' + curLv, '#7DD3FC', 22, true);
    this.recomputeSynergies(true);
    this.emit('unitReroll', { cellIdx: cellIdx, fromId: curId, toId: nextId, level: curLv, cost: cost });
    return { ok: true, unit: newUnit, fromId: curId, toId: nextId, level: curLv, cost: cost };
  };

  BattleEngine.prototype.getRecycleRefund = function (cellIdx) {
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unit) return 0;
    var lv = Math.max(1, Math.min(5, cell.unit.level || 1));
    var refunds = [0, 33, 60, 108, 135, 162];
    return refunds[lv] || 33;
  };

  BattleEngine.prototype.recycleUnit = function (cellIdx) {
    if (this.phase !== 'PLAYING') return { ok: false };
    var cell = this.cells && this.cells[cellIdx];
    if (!cell || !cell.unit) return { ok: false };
    var refund = this.getRecycleRefund(cellIdx);
    var foodId = cell.unit.id;
    cell.unit = null;
    this.gold += refund;
    this.totalGoldEarned += refund;
    var pos = getCellCenter(cell.row, cell.col);
    this._spawnParticles(pos.x, pos.y, '#FDE047', 8, 115, { additive: false, life: 0.25 });
    this.addFloatingText(pos.x, pos.y - 30, '♻️ +' + refund + '金', '#FEF08A', 22, true);
    this.recomputeSynergies(true);
    return { ok: true, refund: refund, foodId: foodId };
  };

  BattleEngine.prototype.getRoguelikeGoldRefreshCost = function () {
    return 80 + (this.rgGoldRefreshCount || 0) * 40;
  };

  BattleEngine.prototype.refreshRoguelikeWithGold = function () {
    if (this.phase !== 'ROGUELIKE') return { ok: false, reason: 'PHASE' };
    var cost = this.getRoguelikeGoldRefreshCost();
    if (this.gold < cost) return { ok: false, reason: 'NO_GOLD', cost: cost };
    this.gold -= cost;
    this.rgGoldRefreshCount = (this.rgGoldRefreshCount || 0) + 1;
    this.roguelikeChoices = this._drawRoguelikeCards();
    this.emit('roguelikeOpen');
    return { ok: true, cost: cost };
  };

  BattleEngine.prototype.canCallWaveEarly = function () {
    return Boolean(this.phase === 'PLAYING' && !this.allWavesSpawned && this.waveTimer > 0.35);
  };

  BattleEngine.prototype.callWaveEarly = function () {
    if (!this.canCallWaveEarly()) return { ok: false };
    this.waveTimer = 0;
    this.gold += 45;
    this.totalGoldEarned += 45;
    this.pushBanner('⚡ 提前开波！+45金币', '#FEF08A', 2.0);
    this.emit('earlyWaveCall', { waveIndex: this.waveIndex + 1, bonus: 45 });
    return { ok: true, bonus: 45 };
  };

  BattleEngine.prototype.tapBreakableProp = function (x, y) {
    if (!this.breakableProps || this.breakableProps.length === 0) return { hit: false };
    for (var i = 0; i < this.breakableProps.length; i++) {
      var p = this.breakableProps[i];
      if (p.broken) continue;
      if (Math.hypot(x - p.x, y - p.y) <= 52) {
        this.focusedEnemyUid = null;
        var nowFocused = (this.focusedPropUid !== p.uid);
        this.focusedPropUid = nowFocused ? p.uid : null;
        var broken = this.damageBreakableProp(p, 30, 'tap');
        return { hit: true, broken: broken, focused: !broken && this.focusedPropUid === p.uid, prop: p };
      }
    }
    return { hit: false };
  };

  BattleEngine.prototype.pushBanner = function (text, color, duration) {
    if (this.banners.length >= 2) this.banners.shift();
    var dur = Math.max(1.8, duration || 2.1);
    this.banners.push({ text: text, color: color || '#F59E0B', timer: dur, maxTimer: dur });
  };

  BattleEngine.prototype._damageEnemy = function (enemy, rawDmg, opts) {
    opts = opts || {};
    if (enemy.id === 'bat' && enemy.slowTimer <= 0 && enemy.freezeTimer <= 0 && !opts.isBurn && this.rng() < 0.25) {
      this.addFloatingText(enemy.x, enemy.y - 22, '闪避!', '#C4B5FD', 22);
      return;
    }

    var dmg = rawDmg;
    var shotLv = opts.unitLevel;
    if (shotLv === 1 && !opts.isBurn && this.waveIndex >= 1 && this.levelId >= 2 && this.levelId <= 10) {
      if (enemy.shield > 0 || enemy.isElite || enemy.isBoss || enemy.id === 'cockroach' || enemy.id === 'beetle') {
        dmg *= 0.60;
      } else if (this.levelId >= 3) {
        dmg *= 0.72;
      }
    }
    if (enemy.id === 'beetle' && !opts.isBurn && !opts.isSplash) dmg *= 0.6;
    if (enemy.id === 'boss_cockroach' && opts.isBurn) dmg *= 1.5;
    if ((enemy.id === 'cat' || enemy.id === 'boss_cat') && enemy.freezeTimer > 0) dmg *= 1.4;
    if ((enemy.isElite || enemy.isBoss) && this.buffs.bossDmgBonus > 0) dmg *= (1 + this.buffs.bossDmgBonus);
    if (enemy.armorBreakTimer > 0) dmg *= 1.25;
    if (enemy.spiceVulnTimer > 0 && (opts.isBurn || opts.projType === 'flame' || opts.projType === 'skewer')) dmg *= 1.35;
    if (this.focusedEnemyUid && enemy.uid === this.focusedEnemyUid) dmg *= 1.15;

    var isCrit = Boolean(opts.isCrit);
    if (isCrit) {
      var shatter = (enemy.freezeTimer > 0 && this.buffs.frostShatterBonus > 0) ? this.buffs.frostShatterBonus : 0;
      dmg *= (2.0 + this.buffs.critDmgBonus + (this.metaCritDmgBonus || 0) + (opts.extraCritDmg || 0) + shatter);
      if (this.buffs.critExecutePct > 0) {
        dmg += Math.max(0, enemy.maxHp - enemy.hp) * this.buffs.critExecutePct;
      }
    }
    if (opts.meltRatio && (enemy.slowTimer > 0 || enemy.freezeTimer > 0)) dmg += rawDmg * opts.meltRatio;

    var finalDmg = Math.max(1, Math.round(dmg));
    var rawHdx = (typeof opts.hitDirX === 'number') ? opts.hitDirX : 0;
    var rawHdy = (typeof opts.hitDirY === 'number') ? opts.hitDirY : -1;
    var hLen = Math.hypot(rawHdx, rawHdy);
    var hitDx = hLen > 0.001 ? (rawHdx / hLen) : 0;
    var hitDy = hLen > 0.001 ? (rawHdy / hLen) : -1;

    enemy.hitFlash = 0.06;
    enemy.hitFlashMax = 0.06;
    enemy.hitJoltX = hitDx * 4;
    enemy.hitJoltY = hitDy * 4;
    enemy.hitJoltTimer = 0.08;
    enemy.hitSquash = 0.08;
    if (opts.hitDirX !== undefined && !opts.isBurn && enemy.carryingSnackIdx < 0) {
      if (!enemy.hitKnockCd || enemy.hitKnockCd <= 0) {
        enemy.hitKnockCd = 0.45;
        enemy.hitKnockX = hitDx * (enemy.isBoss ? 2 : 6);
        enemy.hitKnockY = hitDy * (enemy.isBoss ? 2 : 6);
      }
    } else if (!opts.isBurn && enemy.carryingSnackIdx < 0) {
      enemy.y = Math.max(Config.LAYOUT.ESCAPE_Y + 6, enemy.y - (enemy.isBoss ? 2 : 5));
    }
    if (opts.armorBreak) enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, 3.0);

    if (enemy.skinId === 'mecha' && !opts.silentNumber) {
      this._spawnParticles(enemy.x, enemy.y, '#38BDF8', 3, 120, { additive: true, life: 0.18, dirAngle: Math.atan2(-hitDy, -hitDx), spread: 1.2 });
    }
    var hitShield = enemy.shield > 0 || (enemy.id === 'beetle' && !opts.isBurn && !opts.isSplash);
    var prevShield = enemy.shield || 0;
    var totalDealt = finalDmg;
    if (enemy.shield > 0) {
      var shMult = (opts.shieldMult || 1.0) * (shotLv >= 2 ? 1.25 : (shotLv === 1 ? 0.85 : 1.0));
      var absorbed = Math.min(enemy.shield, Math.round(finalDmg * shMult));
      enemy.shield -= absorbed;
      finalDmg = Math.max(0, finalDmg - Math.round(absorbed / shMult));
      totalDealt = absorbed + finalDmg;
      if (prevShield > 0 && enemy.shield <= 0) {
        this._spawnDebris(enemy.x, enemy.y, 6);
        if (enemy.isBoss) {
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.065);
          this.triggerShake(0.24, 5, -hitDx, -hitDy);
        }
      }
    }
    enemy.hp -= finalDmg;
    var srcFoodId = opts.sourceFoodId || opts.foodId || null;
    if (srcFoodId) {
      this.damageByFood[srcFoodId] = (this.damageByFood[srcFoodId] || 0) + Math.max(1, totalDealt);
    }
    if (enemy.isBoss) {
      this.lastBossHpPct = Math.max(1, Math.round((Math.max(0, enemy.hp) / Math.max(1, enemy.maxHp)) * 100));
    }
    var hitMeta = { x: enemy.x, y: enemy.y, isCrit: isCrit };
    var isElemFreeze = Boolean(opts.isFreeze || opts.projType === 'ice' || opts.projType === 'ice_jelly');
    var isElemBurn = Boolean(opts.isBurn || opts.isPoison || opts.projType === 'flame' || opts.projType === 'tofu');
    var bounceAng = Math.atan2(-hitDy, -hitDx);
    if (!opts.silentNumber && !opts.isBurn) {
      var sparkCol = hitShield ? '#7DD3FC' : (isElemFreeze ? '#38BDF8' : (isElemBurn ? '#FB923C' : '#FEF08A'));
      var sparkCount = 2 + Math.floor(this.rng() * 3); // 2~4 crisp bounce sparks
      this._spawnParticles(enemy.x, enemy.y, sparkCol, sparkCount, 155, {
        additive: true, dirAngle: bounceAng, spread: 1.0, life: 0.18, size: 3
      });
    }
    if (hitShield) {
      if (!opts.silentNumber || !enemy.elemVfxCd || enemy.elemVfxCd <= 0) {
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_hit_shield', x: enemy.x, y: enemy.y, size: 48, additive: true, timer: 0.20, maxTimer: 0.20 });
        this.emit('hitKind', 'shield', hitMeta);
        enemy.elemVfxCd = 0.25;
      }
    } else if (isElemFreeze) {
      this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_hit_element', x: enemy.x, y: enemy.y, size: 46, additive: true, timer: 0.20, maxTimer: 0.20 });
      this.emit('hitKind', 'freeze', hitMeta);
    } else if (isElemBurn) {
      if (!opts.silentNumber || !enemy.elemVfxCd || enemy.elemVfxCd <= 0) {
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_hit_element', x: enemy.x, y: enemy.y, size: 46, additive: true, timer: 0.20, maxTimer: 0.20 });
        this.emit('hitKind', 'burn', hitMeta);
        enemy.elemVfxCd = 0.35;
      }
    } else if (!opts.silentNumber) {
      this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_hit_spark', x: enemy.x, y: enemy.y, size: 42, additive: true, timer: 0.18, maxTimer: 0.18 });
      this.emit('hitKind', 'phys', hitMeta);
    }

    var isHeavyFood = srcFoodId === 'food_12' || srcFoodId === 'food_15' || srcFoodId === 'food_18' || opts.unitLevel >= 5;
    if (opts.unitLevel >= 5 && isCrit) {
      this._pushEffect({ type: 'crit_burst', x: enemy.x, y: enemy.y, radius: 52, timer: 0.22, maxTimer: 0.22 });
      this.triggerShake(0.14, 4, -hitDx, -hitDy);
    } else if (isHeavyFood && !opts.isBurn && (opts.isSplash || srcFoodId === 'food_12' || srcFoodId === 'food_15' || srcFoodId === 'food_18')) {
      this.triggerShake(0.14, 4, -hitDx, -hitDy);
    }

    if (this.buffs.flameNova && enemy.burnStacks >= 3 && !opts.isNova) {
      enemy.burnStacks = 1;
      this._pushEffect({ type: 'splash', x: enemy.x, y: enemy.y, radius: 60, timer: 0.22, maxTimer: 0.22 });
      var novaSq = 85 * 85;
      for (var nIdx = 0; nIdx < this.enemies.length; nIdx++) {
        var ne = this.enemies[nIdx];
        if (!ne._dead && ne.uid !== enemy.uid && distSq(ne.x, ne.y, enemy.x, enemy.y) <= novaSq) {
          this._damageEnemy(ne, rawDmg * 0.45, { isBurn: true, isNova: true, sourceFoodId: srcFoodId || enemy.burnSourceId || 'food_05' });
        }
      }
    }

    var shown = Math.max(1, Math.round(dmg));
    if (isCrit) {
      this.addFloatingText(enemy.x + (this.rng() * 20 - 10), enemy.y - 26, '⚡' + shown + '!', '#FFE047', 38, true);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.025);
      this.triggerShake(0.11, 2.5, -hitDx, -hitDy);
      this.emit('crit', { x: enemy.x, y: enemy.y });
    } else if (!opts.silentNumber) {
      this.addFloatingText(enemy.x + (this.rng() * 18 - 9), enemy.y - 16, String(shown), opts.color || '#FFFBEB', 25, false);
    }

    if (enemy.hp <= 0) {
      this._killEnemy(enemy, opts.killGoldBonus || 0, srcFoodId, hitDx, hitDy);
    } else if (enemy.isBoss && !enemy.enraged && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.enraged = true;
      enemy.dashTimer = 2.0;
      enemy.shield += Math.round(enemy.maxHp * 0.12);
      this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_shockwave', x: enemy.x, y: enemy.y, size: 130, additive: false, timer: 0.45, maxTimer: 0.45 });
      this.bossWarning = { active: true, timer: 1.2, maxTimer: 1.2, bossId: enemy.id, bossName: enemy.name + ' 狂暴' };
      this.triggerShake(0.32, 8, 0, 1);
      this.emit('enemyAttack', 'boss_roar');
      this.pushBanner('🔥 ' + enemy.name + ' 狂暴了！快用锅铲打断！', '#EF4444', 2.4);
    }
  };

  BattleEngine.prototype._killEnemy = function (enemy, synergyGold, sourceFoodId, hitDx, hitDy) {
    if (enemy._dead) return;
    enemy._dead = true;
    this.kills += 1;
    if (sourceFoodId) {
      this.killsByFood[sourceFoodId] = (this.killsByFood[sourceFoodId] || 0) + 1;
    }
    this.waveDefeatedEnemies = Math.min(this.waveTotalEnemies || 1, (this.waveDefeatedEnemies || 0) + 1);
    var kDx = (typeof hitDx === 'number') ? hitDx : (this.rng() < 0.5 ? -0.8 : 0.8);
    var kDy = (typeof hitDy === 'number') ? hitDy : -0.6;
    var kLen = Math.hypot(kDx, kDy);
    if (kLen > 0.001) { kDx /= kLen; kDy /= kLen; } else { kDx = 0.7; kDy = -0.7; }

    if (enemy.isBoss) {
      this.bossKills += 1;
      this.lastBossHpPct = 0;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.09);
      this.triggerShake(0.36, 10, kDx, kDy);
      this._spawnDebris(enemy.x, enemy.y, 8);
    } else if (enemy.isElite) {
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
      this._spawnDebris(enemy.x, enemy.y, 5);
    }
    this.emit('killPop', { isEliteOrBoss: Boolean(enemy.isElite || enemy.isBoss), isBoss: Boolean(enemy.isBoss), x: enemy.x, y: enemy.y });
    this.emit('coin', { x: enemy.x, y: enemy.y });

    var goldGain = enemy.gold + (synergyGold || 0);
    var eSkinTheme = (Config.ENEMY_SKIN_THEME_MAP && enemy.skinId && Config.ENEMY_SKIN_THEME_MAP[enemy.skinId]) || null;
    if (eSkinTheme && eSkinTheme.goldBonus > 0) {
      goldGain = Math.round(goldGain * (1 + eSkinTheme.goldBonus));
    }
    var affixGold = (this.endlessAffix && this.endlessAffix.goldGainBonus) ? this.endlessAffix.goldGainBonus : 0;
    goldGain = Math.round(goldGain * (1 + this.buffs.goldGainBonus + affixGold));
    if (this.wokHeiTimer > 0) goldGain = Math.round(goldGain * 1.35);
    if (!enemy.isBoss) {
      if (this.mode === 'endless' && this.waveIndex >= 8) goldGain = Math.max(3, Math.round(goldGain * 0.68));
      else if (this.mode === 'campaign' && this.levelId <= 5) goldGain = Math.max(3, Math.round(goldGain * 0.82));
      else if (this.waveIndex >= 4) goldGain = Math.max(3, Math.round(goldGain * 0.82));
    }
    if (this.focusedEnemyUid && enemy.uid === this.focusedEnemyUid) {
      this.focusedEnemyUid = null;
      goldGain += 15;
      this.addFloatingText(enemy.x, enemy.y - 78, '🎯 +15 精准赏金', '#FEF08A', 22, true);
    }

    if (eSkinTheme) {
      if (eSkinTheme.smokeBomb) {
        this._spawnParticles(enemy.x, enemy.y, '#6366F1', 6, 130, { additive: false, life: 0.25 });
      }
      if (eSkinTheme.mechSparks) {
        this._spawnParticles(enemy.x, enemy.y, '#38BDF8', 6, 145, { additive: true, life: 0.22 });
      }
      if (eSkinTheme.shardDropChance > 0 && this.rng() < eSkinTheme.shardDropChance) {
        this.bonusShardsEarned = (this.bonusShardsEarned || 0) + 1;
        if (NS.Storage) {
          var sd = NS.Storage.get();
          sd.skinShards = (sd.skinShards || 0) + 1;
        }
        this.addFloatingText(enemy.x, enemy.y - 72, '✨+1碎片!', '#E879F9', 22);
      }
      if (enemy.skinId && enemy.skinId !== 'default') {
        this.emit('enemySkinSfx', enemy.skinId);
      }
    }

    this.gold += goldGain;
    this.totalGoldEarned += goldGain;
    this.addWokHei(enemy.isElite || enemy.isBoss ? 5 : 1);

    this.combo += 1;
    this.comboTimer = 3.5;
    this.comboBounce = 0.25;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (this.combo === 5 || this.combo === 10 || this.combo === 20 || this.combo === 50 || this.combo === 100) {
      this.emit('comboTier', this.combo);
    }
    if (this.combo === 20 || this.combo === 50 || this.combo === 100) {
      var bonusWh = this.combo === 100 ? 30 : (this.combo === 50 ? 20 : 10);
      this.addWokHei(bonusWh);
      this.addFloatingText(600, 420, this.combo + '连击! 锅气+' + bonusWh, '#FB923C', 28);
    }

    this.addFloatingText(enemy.x, enemy.y - 52, '+' + goldGain + '币', '#FBBF24', 24, false, 'gold');
    // Layer 5: 6~10 crisp colorful star pop particles (no muddy smoke)
    this._spawnParticles(enemy.x, enemy.y, '#FACC15', enemy.isBoss ? 10 : (6 + Math.floor(this.rng() * 5)), 175, {
      additive: false, shape: 'star',
      colors: ['#FACC15', '#FB923C', '#38BDF8', '#F472B6', '#4ADE80'],
      life: 0.30, size: enemy.isBoss ? 7 : 5
    });

    if (enemy.carryingSnackIdx >= 0) {
      var snack = this.snacks[enemy.carryingSnackIdx];
      if (snack && snack.state === 'carried') {
        snack.state = 'returning';
        snack.returnFromX = enemy.x;
        snack.returnFromY = enemy.y;
        snack.returnT = 0;
        this.pushBanner('成功抢回【' + snack.name + '】！', '#10B981', 2.1);
        this.emit('recover');
      }
    }

    var cfg = Config.ENEMIES[enemy.id] || {};
    var fleeDur = enemy.isBoss ? 0.65 : 0.32;
    this.fleeingEnemies.push({
      id: enemy.id,
      type: enemy.id,
      color: cfg.color || '#64748B',
      x: enemy.x,
      y: enemy.y,
      vx: kDx * (220 + this.rng() * 110),
      vy: -240 - this.rng() * 90 + kDy * 80,
      angle: 0,
      rotSpeed: (kDx >= 0 ? 1 : -1) * (10 + this.rng() * 6),
      radius: enemy.radius,
      isElite: Boolean(enemy.isElite),
      isBoss: Boolean(enemy.isBoss),
      isKnockout: true,
      line: enemy.isBoss ? (cfg.fleeLine || '夜宵我还会回来的！') : '',
      timer: fleeDur,
      maxTimer: fleeDur
    });
    this.emit('enemyFlee', enemy.id);

    if (this.mode === 'endless' && this.kills >= this.nextRoguelikeKills) {
      this.nextRoguelikeKills += 25;
      this.triggerRoguelike();
    }

    if (this.mode !== 'endless' && this.allWavesSpawned && this.phase === 'PLAYING') {
      var aliveCount = 0;
      for (var al = 0; al < this.enemies.length; al++) {
        if (!this.enemies[al]._dead && this.enemies[al].hp > 0) aliveCount++;
      }
      if (aliveCount === 0 && this.slowMoTimer <= 0) {
        this.slowMoTimer = 0.45;
        this.timeScale = 0.25;
        this.koFocus = { x: enemy.x, y: enemy.y, timer: 0.45, maxTimer: 0.45 };
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_ko_flash', x: enemy.x, y: enemy.y, size: 220, additive: true, timer: 0.45, maxTimer: 0.45 });
        this.emit('slowmoKo');
      }
    }
  };

  BattleEngine.prototype._findTargetForUnit = function (cell, unit) {
    var pos = getCellCenter(cell.row, cell.col);
    var cfg = Config.FOODS[unit.id] || Config.FOODS.food_01;
    var range = (cfg.range || 280) * (1 + (unit.level - 1) * 0.05) * (cell.buffType === 'range' ? 1.25 : 1);
    var rangeSq = range * range;
    var best = null;
    var bestScore = -1e9;
    var isAntiAir = unit.id === 'food_02';

    if (this.focusedEnemyUid) {
      var feRangeSq = (range * 1.15) * (range * 1.15);
      for (var fei = 0; fei < this.enemies.length; fei++) {
        var fe = this.enemies[fei];
        if (!fe._dead && fe.hp > 0 && !fe.inTunnel && fe.uid === this.focusedEnemyUid && distSq(fe.x, fe.y, pos.x, pos.y) <= feRangeSq) {
          return fe;
        }
      }
    }

    if (this.focusedPropUid && this.breakableProps && this.breakableProps.length > 0) {
      var emergencyEnemy = null;
      var emergencyScore = -1e9;
      var dangerLineY = Config.LAYOUT.SNACK_LINE_Y - 210;
      for (var emi = 0; emi < this.enemies.length; emi++) {
        var em = this.enemies[emi];
        if (em._dead || em.hp <= 0 || em.inTunnel) continue;
        if (em.carryingSnackIdx < 0 && em.y < dangerLineY) continue;
        if (distSq(em.x, em.y, pos.x, pos.y) > rangeSq) continue;
        var emScore = (em.carryingSnackIdx >= 0 ? 5000 : 0) + (em.pathProgress || em.y);
        if (emScore > emergencyScore) { emergencyScore = emScore; emergencyEnemy = em; }
      }
      if (emergencyEnemy) return emergencyEnemy;
      var fRangeSq = (range * 1.2) * (range * 1.2);
      for (var fpi = 0; fpi < this.breakableProps.length; fpi++) {
        var fp = this.breakableProps[fpi];
        if (!fp.broken && fp.uid === this.focusedPropUid && distSq(fp.x, fp.y, pos.x, pos.y) <= fRangeSq) {
          return { isPropTarget: true, propUid: fp.uid, uid: fp.uid, x: fp.x, y: fp.y };
        }
      }
    }

    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e._dead || e.hp <= 0 || e.inTunnel) continue;
      if (distSq(e.x, e.y, pos.x, pos.y) > rangeSq) continue;
      var score = (e.pathProgress || e.y);
      if (isAntiAir && e.flying) score += 900;
      if (e.carryingSnackIdx >= 0) score += 1200;
      if (score > bestScore) { bestScore = score; best = e; }
    }
    return best;
  };

  BattleEngine.prototype._fireUnit = function (cell, unit, target) {
    var pos = getCellCenter(cell.row, cell.col);
    var aimAngle = Math.atan2(target.y - pos.y, target.x - pos.x);
    unit.aimAngle = aimAngle;
    unit.attackDur = 0.34;
    unit.attackAnim = 0.34;
    unit.attackSide = -(unit.attackSide || 1);
    unit.pendingShot = {
      isPropTarget: Boolean(target.isPropTarget),
      propUid: target.propUid || null,
      targetUid: target.uid,
      targetX: target.x,
      targetY: target.y,
      aimAngle: aimAngle,
      fired: false
    };
  };

  BattleEngine.prototype._releaseUnitShot = function (cell, unit, shot) {
    var pos = getCellCenter(cell.row, cell.col);
    var cfg = Config.FOODS[unit.id] || Config.FOODS.food_01;
    var lv = unit.level || 1;
    var PROJ_SCALES = [1.0, 1.25, 1.50, 1.80, 2.20];
    var lvScale = PROJ_SCALES[clamp(lv - 1, 0, 4)];
    var slotAtkBonus = cell.buffType === 'atk' ? 0.30 : 0;
    var slotCritBonus = cell.buffType === 'crit' ? 0.18 : 0;
    var affixCritBonus = (this.endlessAffix && this.endlessAffix.critChanceBonus) ? this.endlessAffix.critChanceBonus : 0;
    var fSkinId = (NS.Storage && NS.Storage.getEquippedFoodSkin) ? NS.Storage.getEquippedFoodSkin(unit.id) : 'default';
    var fSkinTheme = (Config.FOOD_SKIN_THEME_MAP && Config.FOOD_SKIN_THEME_MAP[fSkinId]) || {};
    if (shot.isPropTarget && this.breakableProps) {
      var tgtProp = null;
      for (var fpi = 0; fpi < this.breakableProps.length; fpi++) {
        if (!this.breakableProps[fpi].broken && this.breakableProps[fpi].uid === shot.propUid) { tgtProp = this.breakableProps[fpi]; break; }
      }
      if (tgtProp) {
        var fAim = Math.atan2(tgtProp.y - pos.y, tgtProp.x - pos.x);
        var fHeavy = unit.id === 'food_01' || unit.id === 'food_05' || unit.id === 'food_12' || unit.id === 'food_15' || unit.id === 'food_18' || lv >= 5;
        var fRapid = unit.id === 'food_02' || unit.id === 'food_10';
        unit.aimAngle = fAim;
        unit.muzzleFlash = 0.07;
        unit.muzzleMaxDur = 0.07;
        unit.muzzleColor = cfg.projColor || '#F97316';
        unit.recoilAngle = fAim;
        unit.recoilDur = 0.12;
        unit.recoilTimer = 0.12;
        unit.recoilPower = fHeavy ? 12 : (fRapid ? 5 : 8);
        this.emit('shoot', unit.id, { x: pos.x, y: pos.y, isHeavy: fHeavy, isCrit: false, lv: lv });
        this.damageBreakableProp(tgtProp, Math.max(15, Math.round(Config.getFoodAtk(unit.id, lv) * (1 + this.buffs.teamAtkBonus + this.decorAtkBonus))), 'focus');
        return;
      }
    }
    var tgt = null;
    for (var k = 0; k < this.enemies.length; k++) {
      if (this.enemies[k].uid === shot.targetUid && !this.enemies[k]._dead && !this.enemies[k].inTunnel) {
        tgt = this.enemies[k];
        break;
      }
    }
    var tx = tgt ? tgt.x : shot.targetX;
    var ty = tgt ? tgt.y : shot.targetY;
    var shotDist = Math.hypot(tx - pos.x, ty - pos.y);
    var roleId = cfg.culinaryRole || 'wok_melee';
    var roleRangeMult = (roleId === 'crispy_ranged' && shotDist >= 220) ? 1.18 : 1.0;
    var roleCritBonus = (roleId === 'wok_melee' && shotDist <= 185) ? 0.08 : 0;
    var roleCcMult = roleId === 'flavor_support' ? 1.15 : 1.0;
    if (roleId === 'wok_melee' && shotDist <= 185) {
      this.addWokHei(0.45);
    }

    var plateAtkBonus = (cell.plateLevel || 0) * 0.22;
    var lv1Mult = (this.mode === 'endless' || (this.mode === 'campaign' && this.levelId >= 2 && this.levelId <= 5)) ? 0.85 : 1.0;
    var lvCombatMult = ([lv1Mult, 1.18, 1.28, 1.38, 1.48])[clamp(lv - 1, 0, 4)];
    var baseAtk = Config.getFoodAtk(unit.id, lv) * lvCombatMult * (1 + this.buffs.teamAtkBonus + this.decorAtkBonus + (this.talentAtkBonus || 0) + unit.cakeAtkBonus + slotAtkBonus + plateAtkBonus + (fSkinTheme.atkBonus || 0)) * roleRangeMult;
    var critChance = (unit.id === 'food_08' ? 0.2 : 0.05) + this.buffs.critChanceBonus + unit.synergyCritChance + slotCritBonus + affixCritBonus + (fSkinTheme.critBonus || 0) + roleCritBonus + (this.wokHeiTimer > 0 ? 0.2 : 0);
    var isCrit = (unit.id === 'food_08' && lv >= 5) ? true : (this.rng() < critChance);
    var skinCritDmgBonus = fSkinTheme.critDmgBonus || 0;

    if (fSkinTheme.galaxyBurstEvery > 0) {
      unit.skinAtkCount = (unit.skinAtkCount || 0) + 1;
      if (unit.skinAtkCount % fSkinTheme.galaxyBurstEvery === 0) {
        this.addWokHei(fSkinTheme.galaxyWokHei || 3);
        this._pushEffect({ type: 'splash', x: shot.targetX, y: shot.targetY, radius: 115, timer: 0.34, maxTimer: 0.34 });
        this._spawnParticles(shot.targetX, shot.targetY, '#E879F9', 10, 140, true);
        this.addFloatingText(shot.targetX, shot.targetY - 36, '🌌星河爆裂!', '#E879F9', 24);
        var gbSq = 115 * 115;
        for (var gbi = 0; gbi < this.enemies.length; gbi++) {
          var gbe = this.enemies[gbi];
          if (!gbe._dead && distSq(gbe.x, gbe.y, shot.targetX, shot.targetY) <= gbSq) {
            this._damageEnemy(gbe, baseAtk * 0.65, { isSplash: true, sourceFoodId: unit.id });
          }
        }
      }
    }

    var aim = Math.atan2(ty - pos.y, tx - pos.x);
    var isHeavyShot = unit.id === 'food_01' || unit.id === 'food_05' || unit.id === 'food_12' || unit.id === 'food_15' || unit.id === 'food_18' || lv >= 5;
    var isRapidShot = unit.id === 'food_02' || unit.id === 'food_10';
    unit.aimAngle = aim;
    unit.muzzleFlash = 0.07;
    unit.muzzleMaxDur = 0.07;
    unit.muzzleColor = cfg.projColor || (cfg.projType === 'ice' ? '#38BDF8' : (cfg.projType === 'flame' ? '#F97316' : '#FACC15'));
    unit.muzzleScale = lvScale;
    unit.recoilAngle = aim;
    unit.recoilDur = 0.12;
    unit.recoilTimer = 0.12;
    unit.recoilPower = isHeavyShot ? 12 : (isRapidShot ? 5 : 8);
    this.emit('shoot', unit.id, { x: pos.x, y: pos.y, isHeavy: isHeavyShot, isCrit: isCrit, lv: lv });

    var muzzleDist = cfg.muzzleDist || 36;
    var mx = pos.x + Math.cos(aim) * muzzleDist;
    var my = pos.y + Math.sin(aim) * muzzleDist;

    this._pushEffect({ type: 'dust_ring', x: pos.x, y: pos.y + 22, timer: 0.26, maxTimer: 0.26 });
    if (lv >= 3) {
      this._pushEffect({
        type: 'impact_ring', x: pos.x, y: pos.y + 16,
        color: lv >= 5 ? '#FACC15' : '#38BDF8',
        radius: 30 * lvScale, timer: 0.22, maxTimer: 0.22
      });
    }

    if (unit.id === 'food_04') {
      this._pushEffect({ type: 'magic_circle', x: pos.x, y: pos.y + 16, radius: 52 * lvScale, timer: 0.32, maxTimer: 0.32 });
    } else if (unit.id === 'food_10') {
      this._pushEffect({ type: 'noodle_whip', x1: mx, y1: my, x2: tx, y2: ty, timer: 0.22, maxTimer: 0.22 });
    } else if (unit.id === 'food_08' && isCrit) {
      this._pushEffect({ type: 'slash_line', x: tx, y: ty, angle: aim + 0.5, timer: 0.20, maxTimer: 0.20 });
    }

    var angles = [0];
    var extraSplash = 0;
    var extraPierce = 0;
    var extraBounce = 0;
    var extraSplit = 0;
    var knockbackAmt = 0;
    var isBoomerang = unit.id === 'food_14';
    var shieldMult = 1.0;
    var armorBreak = unit.id === 'food_13';
    var poisonRadius = unit.id === 'food_16' ? (76 * lvScale) : 0;

    if (unit.id === 'food_01') {
      if (lv === 2) angles = [-0.07, 0.07];
      else if (lv === 3) { angles = [0]; extraPierce = 2; }
      else if (lv === 4) { angles = [-0.14, 0, 0.14]; extraSplash = 75; }
      else if (lv >= 5) { angles = [-0.16, -0.08, 0, 0.08, 0.16]; extraPierce = 5; extraSplash = 95; }
      if (this.buffs.evoBurgerWhirl && lv >= 3) {
        extraSplash = Math.max(extraSplash, 125);
        knockbackAmt = Math.max(knockbackAmt, 42);
      }
    } else if (unit.id === 'food_02') {
      if (lv === 2) angles = [-0.06, 0.06];
      else if (lv === 3) angles = [-0.11, 0, 0.11];
      else if (lv === 4) { angles = [-0.15, -0.05, 0.05, 0.15]; extraPierce = 1; }
      else if (lv >= 5) { angles = [-0.18, -0.09, 0, 0.09, 0.18]; extraSplash = 90; }
      if (this.buffs.evoFriesRain && lv >= 3) {
        angles = angles.concat([-0.24, 0.24]);
        extraSplit += 1;
      }
    } else if (unit.id === 'food_03') {
      if (lv === 2) angles = [-0.08, 0.08];
      else if (lv === 3) { angles = [-0.12, 0, 0.12]; extraBounce = 3; }
      else if (lv === 4) {
        angles = [0];
        this.laserBeams.push({ x: pos.x, y: pos.y - 26, col: cell.col, width: 32, timer: 0.24, maxTimer: 0.24 });
      } else if (lv >= 5) {
        angles = [-0.12, 0, 0.12];
        this.laserBeams.push({ x: pos.x - 14, y: pos.y - 26, col: cell.col, width: 26, timer: 0.28, maxTimer: 0.28 });
        this.laserBeams.push({ x: pos.x + 14, y: pos.y - 26, col: cell.col, width: 26, timer: 0.28, maxTimer: 0.28 });
      }
      if (this.buffs.evoMilkteaNova && lv >= 3) {
        unit.evoMilkCount = (unit.evoMilkCount || 0) + 1;
        if (unit.evoMilkCount % 3 === 0) {
          this._pushEffect({ type: 'vfx_sprite', imgKey: 'proj_ice_nova', x: 375, y: 600, size: 320, additive: true, timer: 0.45, maxTimer: 0.45 });
          for (var emi = 0; emi < this.enemies.length; emi++) {
            var eme = this.enemies[emi];
            if (eme._dead) continue;
            eme.slowTimer = Math.max(eme.slowTimer, 2.2);
            eme.slowPct = Math.max(eme.slowPct, 0.45);
            if (!eme.isBoss) eme.freezeTimer = Math.max(eme.freezeTimer, 0.9);
            this._damageEnemy(eme, baseAtk * 0.6, { isSplash: true, sourceFoodId: 'food_03' });
          }
          this.emit('freeze');
        }
      }
    } else if (unit.id === 'food_18' && this.buffs.evoOysterTwin && lv >= 3) {
      this.laserBeams.push({ x: pos.x - 16, y: pos.y - 24, col: cell.col, width: 22, timer: 0.26, maxTimer: 0.26 });
      this.laserBeams.push({ x: pos.x + 16, y: pos.y - 24, col: cell.col, width: 22, timer: 0.26, maxTimer: 0.26 });
      extraPierce += 2;
      baseAtk *= 1.35;
    } else if (unit.id === 'food_04') {
      if (lv === 2) extraSplash = 85;
      else if (lv >= 4) { angles = [-0.12, 0, 0.12]; knockbackAmt = 26; }
    } else if (unit.id === 'food_05') {
      if (lv === 2) angles = [-0.09, 0.09];
      else if (lv === 3) { angles = [-0.12, 0, 0.12]; extraSplash = 70; }
      else if (lv === 4) { angles = [-0.16, -0.05, 0.05, 0.16]; extraSplash = 90; }
      else if (lv >= 5) { angles = [-0.22, -0.11, 0, 0.11, 0.22]; extraSplash = 110; }
    } else if (unit.id === 'food_06') {
      if (lv === 2) { angles = [-0.08, 0.08]; extraSplash = 75; }
      else if (lv === 3) angles = [-0.12, 0, 0.12];
      else if (lv === 4) { angles = [-0.12, 0, 0.12]; extraSplash = 120; }
      else if (lv >= 5) { angles = [-0.16, -0.05, 0.05, 0.16]; extraSplash = 135; }
    } else if (unit.id === 'food_07') {
      if (lv === 2) { angles = [-0.09, 0.09]; extraBounce = 3; }
      else if (lv === 3) { angles = [0]; extraBounce = 5; extraSplash = 135; }
      else if (lv === 4) { angles = [-0.10, 0.10]; extraBounce = 5; extraSplash = 145; }
      else if (lv >= 5) { angles = [-0.12, 0, 0.12]; extraBounce = 8; extraSplash = 175; }
    } else if (unit.id === 'food_08') {
      if (lv === 2) angles = [-0.11, 0.11];
      else if (lv === 3) { angles = [-0.14, 0, 0.14]; extraPierce = 2; }
      else if (lv === 4) { angles = [-0.16, -0.05, 0.05, 0.16]; extraPierce = 2; }
      else if (lv >= 5) { angles = [-0.20, -0.10, 0, 0.10, 0.20]; extraPierce = 3; }
    } else if (unit.id === 'food_09') {
      if (lv === 1) angles = [-0.08, 0.08];
      else if (lv === 2) angles = [-0.12, 0, 0.12];
      else if (lv === 3) { angles = [-0.16, -0.05, 0.05, 0.16]; extraSplash = 70; }
      else if (lv === 4) { angles = [-0.18, -0.09, 0, 0.09, 0.18]; knockbackAmt = 28; }
      else if (lv >= 5) { angles = [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24]; extraSplash = 85; }
    } else if (unit.id === 'food_10') {
      if (lv === 2) angles = [-0.07, 0.07];
      else if (lv === 3) { angles = [-0.10, 0, 0.10]; extraPierce = 4; }
      else if (lv === 4) { angles = [-0.14, -0.05, 0.05, 0.14]; extraPierce = 4; }
      else if (lv >= 5) { angles = [-0.18, -0.09, 0, 0.09, 0.18]; extraPierce = 6; }
    } else if (unit.id === 'food_11') {
      if (lv === 2) angles = [-0.08, 0.08];
      else if (lv === 3) angles = [-0.12, 0, 0.12];
      else if (lv === 4) angles = [-0.15, -0.05, 0.05, 0.15];
      else if (lv >= 5) angles = [-0.18, -0.09, 0, 0.09, 0.18];
    } else if (unit.id === 'food_12') {
      if (lv === 2) angles = [-0.08, 0.08];
      else if (lv === 3) { angles = [0]; extraSplit = 3; }
      else if (lv === 4) { angles = [-0.12, 0, 0.12]; extraSplit = 3; }
      else if (lv >= 5) { angles = [-0.12, 0, 0.12]; extraSplit = 6; }
    } else if (unit.id === 'food_13') {
      if (lv === 2) angles = [-0.10, 0.10];
      else if (lv === 3) angles = [-0.13, 0, 0.13];
      else if (lv >= 4) { angles = [-0.14, 0, 0.14]; extraSplash = 110; }
    } else if (unit.id === 'food_14') {
      if (lv === 2) angles = [-0.09, 0.09];
      else if (lv === 3) { angles = [-0.10, 0.10]; extraPierce = 2; }
      else if (lv === 4) { angles = [-0.14, 0, 0.14]; extraPierce = 3; }
      else if (lv >= 5) { angles = [-0.16, -0.05, 0.05, 0.16]; extraPierce = 4; }
    } else if (unit.id === 'food_15') {
      if (lv === 1) angles = [-0.14, 0, 0.14];
      else if (lv === 2) angles = [-0.16, -0.05, 0.05, 0.16];
      else if (lv === 3) angles = [-0.20, -0.10, 0, 0.10, 0.20];
      else if (lv === 4) angles = [-0.24, -0.17, -0.10, -0.03, 0.03, 0.10, 0.17, 0.24];
      else if (lv >= 5) angles = [-0.28, -0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21, 0.28];
    } else if (unit.id === 'food_16') {
      if (lv === 2) angles = [-0.10, 0.10];
      else if (lv >= 3) { angles = [-0.14, 0, 0.14]; extraSplash = 125; }
    } else if (unit.id === 'food_17') {
      if (lv === 2) { angles = [-0.08, 0.08]; extraBounce = 2; }
      else if (lv === 3) { angles = [-0.12, 0, 0.12]; extraBounce = 3; }
      else if (lv === 4) { angles = [-0.15, -0.05, 0.05, 0.15]; extraBounce = 4; }
      else if (lv >= 5) { angles = [-0.18, -0.09, 0, 0.09, 0.18]; extraBounce = 5; extraSplash = 90; }
    } else if (unit.id === 'food_18') {
      shieldMult = lv >= 2 ? 1.45 : 1.25;
      extraPierce = 3;
      if (lv >= 3) angles = [-0.08, 0.08];
      if (lv >= 4) extraSplash = 115;
      if (lv >= 5) {
        this.laserBeams.push({ x: pos.x, y: pos.y - 28, col: cell.col, width: 48, timer: 0.32, maxTimer: 0.32 });
      }
    }

    var dmgScale = angles.length === 1 ? 1.0 : (angles.length === 2 ? 0.65 : (angles.length === 3 ? 0.52 : (angles.length <= 5 ? 0.42 : 0.30)));

    for (var s = 0; s < angles.length; s++) {
      var a = aim + angles[s];
      var perpX = -Math.sin(a) * (angles.length > 1 ? (s - (angles.length - 1) * 0.5) * 10 : 0);
      var perpY = Math.cos(a) * (angles.length > 1 ? (s - (angles.length - 1) * 0.5) * 10 : 0);
      this._pushProjectile({
        x: mx + perpX,
        y: my + perpY,
        startX: mx + perpX,
        startY: my + perpY,
        trail: [],
        angle: a,
        flightAngle: a,
        unitLevel: lv,
        arcHeight: unit.id === 'food_12' ? 92 : 0,
        targetUid: shot.targetUid,
        targetX: tx + perpX * 1.4,
        targetY: ty + perpY * 1.4,
        speed: unit.id === 'food_12' ? 540 : (unit.id === 'food_02' || unit.id === 'food_15' ? 880 : 760),
        foodId: unit.id,
        projType: cfg.projType || 'burger',
        dmg: baseAtk * dmgScale,
        isCrit: isCrit,
        extraCritDmg: (unit.synergyCritDmg || 0) + skinCritDmgBonus,
        skinId: fSkinId,
        skinTrailColor: fSkinTheme.trailColor || null,
        skinSlowPct: fSkinTheme.slowPct || 0,
        skinSlowDur: fSkinTheme.slowDur || 0,
        skinChainShockPct: fSkinTheme.chainShockPct || 0,
        meltRatio: unit.synergyMeltRatio,
        killGoldBonus: unit.synergyKillGold,
        splashRadius: extraSplash > 0 ? extraSplash : (unit.id === 'food_12' ? 190 : (unit.id === 'food_07' ? 115 : 0)),
        bounceLeft: extraBounce > 0 ? extraBounce : (unit.id === 'food_07' ? (4 + this.buffs.pizzaBounceBonus) : (unit.id === 'food_03' ? 3 : (unit.id === 'food_17' ? 1 : 0))),
        projScale: lvScale * (unit.id === 'food_07' ? (1.15 + this.buffs.pizzaSizeBonus * 0.4) : 1),
        hitUids: {},
        pierceLeft: (extraPierce > 0 ? extraPierce : (unit.id === 'food_10' ? 2 : 0)) + unit.synergyPierceBonus,
        burnDps: (unit.id === 'food_05' || (unit.id === 'food_14' && lv >= 3) || (unit.id === 'food_15' && lv >= 3)) ? (5 * (1 + (lv - 1) * 0.25)) : 0,
        freezeChance: unit.id === 'food_06' ? (lv >= 5 ? 0.45 : 0.15) : (unit.id === 'food_17' ? (lv >= 3 ? 0.25 : 0.15) : 0),
        slowPct: (unit.id === 'food_03' || unit.id === 'food_17' || (unit.id === 'food_07' && lv >= 4)) ? (0.32 + this.buffs.slowBonusPct) : (unit.id === 'food_06' ? 0.25 : 0),
        slowDur: (2.0 + this.buffs.slowDurationBonus) * roleCcMult,
        stunDur: (unit.id === 'food_12' ? 0.45 : ((unit.id === 'food_10' && lv >= 5) ? 0.45 : 0)) * roleCcMult,
        splitCount: extraSplit,
        boomerang: isBoomerang,
        returning: false,
        knockback: knockbackAmt,
        armorBreak: armorBreak,
        shieldMult: shieldMult,
        poisonRadius: poisonRadius
      });
    }
  };

  BattleEngine.prototype.update = function (dt) {
    if (this.paused || this.phase !== 'PLAYING') return;
    dt = clamp(dt, 0, 0.05);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.shakeTimer === 0) this.shakeIntensity = 0;
      }
      if (this.spatulaAnim > 0) this.spatulaAnim = Math.max(0, this.spatulaAnim - dt);
      return;
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (this.koFocus) this.koFocus.timer = this.slowMoTimer;
      if (this.slowMoTimer === 0) {
        this.timeScale = 1.0;
        this.koFocus = null;
      } else {
        this.timeScale = 0.25;
      }
      dt = dt * this.timeScale;
    } else {
      this.timeScale = 1.0;
    }
    this.elapsed += dt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    if (this.spatulaAnim > 0) this.spatulaAnim = Math.max(0, this.spatulaAnim - dt);
    if (this.spatulaFlashTimer > 0) this.spatulaFlashTimer = Math.max(0, this.spatulaFlashTimer - dt);
    if (this.spatulaCd > 0) this.spatulaCd = Math.max(0, this.spatulaCd - dt);
    if (this.waveWarningBubble && this.waveWarningBubble.timer > 0) {
      this.waveWarningBubble.timer = Math.max(0, this.waveWarningBubble.timer - dt);
    }
    if (this.breakableProps && this.breakableProps.length > 0) {
      for (var bpu = 0; bpu < this.breakableProps.length; bpu++) {
        var brp = this.breakableProps[bpu];
        if (brp.hitFlash > 0) brp.hitFlash = Math.max(0, brp.hitFlash - dt);
        if (brp.shakeTimer > 0) brp.shakeTimer = Math.max(0, brp.shakeTimer - dt);
      }
    }
    if (this.wokHeiTimer > 0) {
      this.wokHeiTimer = Math.max(0, this.wokHeiTimer - dt);
      if (this.rng() < 0.45) {
        this._spawnParticles(40 + this.rng() * 670, 1110, this.rng() < 0.5 ? '#F97316' : '#FACC15', 1, 130, true);
      }
    }
    if (this.teamHasteTimer > 0) this.teamHasteTimer = Math.max(0, this.teamHasteTimer - dt);
    if (this.skillSpeechCooldown > 0) this.skillSpeechCooldown = Math.max(0, this.skillSpeechCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }
    if (this.comboBounce > 0) this.comboBounce = Math.max(0, this.comboBounce - dt);
    if (this.bossWarning && this.bossWarning.active) {
      this.bossWarning.timer -= dt;
      if (this.bossWarning.timer <= 0) this.bossWarning = null;
    }
    if (this.waveGuideTimer > 0) {
      this.waveGuideTimer = Math.max(0, this.waveGuideTimer - dt);
    }
    if (this.synergyPulseTimer > 0) {
      this.synergyPulseTimer = Math.max(0, this.synergyPulseTimer - dt);
    }
    if (this.railDriftCd > 0) {
      this.railDriftCd = Math.max(0, this.railDriftCd - dt);
    }
    if (this.hazardTelegraphs && this.hazardTelegraphs.length > 0) {
      for (var htu = this.hazardTelegraphs.length - 1; htu >= 0; htu--) {
        var htuItem = this.hazardTelegraphs[htu];
        htuItem.timer -= dt;
        var htCell = this.cells[htuItem.cellIdx];
        if (!htCell || !htCell.unit || htCell.unit.uid !== htuItem.unitUid) {
          this.hazardTelegraphs.splice(htu, 1);
          continue;
        }
        if (htuItem.timer <= 0) {
          this.hazardTelegraphs.splice(htu, 1);
          var hPos = getCellCenter(htCell.row, htCell.col);
          if (htuItem.kind === 'web') {
            htCell.unit.webTimer = Math.max(htCell.unit.webTimer || 0, 3.0);
            this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_web', x: hPos.x, y: hPos.y, size: 78, timer: 0.55, maxTimer: 0.55 });
            this.emit('enemyAttack', 'web');
            this.addFloatingText(hPos.x, hPos.y - 36, '被网减速!', '#C084FC', 22);
          } else {
            htCell.unit.stunTimer = Math.max(htCell.unit.stunTimer || 0, 2.0);
            this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_shockwave', x: hPos.x, y: hPos.y + 8, size: 96, additive: true, timer: 0.42, maxTimer: 0.42 });
            this.emit('enemyAttack', 'pounce');
            this.addFloatingText(hPos.x, hPos.y - 36, '被扑晕!', '#FB7185', 22);
          }
        }
      }
    }

    this.passiveGoldTimer += dt;
    if (this.passiveGoldTimer >= 1.0) {
      this.passiveGoldTimer -= 1.0;
      var pGold = (this.mode !== 'campaign' || this.levelId >= 11) ? 2 : 1;
      this.gold += pGold;
      this.totalGoldEarned += pGold;
    }

    if (!this.allWavesSpawned) {
      if (this.waveTimer > 0) {
        this.waveTimer -= dt;
      } else {
        this.waveSpawnElapsed += dt;
        while (this.waveQueue.length > 0 && this.waveQueue[0].time <= this.waveSpawnElapsed) {
          var nextSpawn = this.waveQueue.shift();
          this._spawnEnemy(nextSpawn.type, nextSpawn.col);
        }
        if (this.waveQueue.length === 0 && this.enemies.length === 0) {
          var finishedWave = this.waveIndex;
          var hasMoreWaves = this.mode === 'endless' || (this.waveIndex + 1 < this.levelCfg.waves.length);
          this._setupWave(this.waveIndex + 1);
          if (NS.RenderArt && typeof NS.RenderArt.invalidateStageCache === 'function') NS.RenderArt.invalidateStageCache();
          if (hasMoreWaves && (this.levelId === 1 || this.levelId >= 3 || this.mode !== 'campaign')) {
            if (this.mode !== 'campaign' || (this.levelId === 1 ? (finishedWave === 1) : (this.levelId <= 10 ? (finishedWave === 1 || finishedWave === 3) : (finishedWave >= 1 && finishedWave <= 3)))) {
              this.triggerRoguelike();
            }
          }
        }
      }
    }

    // Update food units
    for (var i = 0; i < this.cells.length; i++) {
      var cell = this.cells[i];
      if (cell.summonBounce > 0) cell.summonBounce = Math.max(0, cell.summonBounce - dt);
      if (cell.shakeTimer > 0) cell.shakeTimer = Math.max(0, cell.shakeTimer - dt);
      var unit = cell.unit;
      if (!unit) continue;
      if (unit.spawnAnim > 0) unit.spawnAnim = Math.max(0, unit.spawnAnim - dt);
      if (unit.mergeAnim > 0) unit.mergeAnim = Math.max(0, unit.mergeAnim - dt);
      if (unit.attackAnim > 0) {
        unit.attackAnim = Math.max(0, unit.attackAnim - dt);
        if (unit.pendingShot && !unit.pendingShot.fired && (unit.attackDur - unit.attackAnim) >= unit.attackDur * 0.30) {
          unit.pendingShot.fired = true;
          this._releaseUnitShot(cell, unit, unit.pendingShot);
        }
      } else if (unit.pendingShot && !unit.pendingShot.fired) {
        unit.pendingShot.fired = true;
        this._releaseUnitShot(cell, unit, unit.pendingShot);
      }
      if (unit.muzzleFlash > 0) unit.muzzleFlash = Math.max(0, unit.muzzleFlash - dt);
      if (unit.recoilTimer > 0) unit.recoilTimer = Math.max(0, unit.recoilTimer - dt);
      if (unit.skillCastFlash > 0) unit.skillCastFlash = Math.max(0, unit.skillCastFlash - dt);
      if (unit.rapidFireTimer > 0) unit.rapidFireTimer = Math.max(0, unit.rapidFireTimer - dt);
      if (unit.dodgeFrenzyTimer > 0) unit.dodgeFrenzyTimer = Math.max(0, unit.dodgeFrenzyTimer - dt);
      if (unit.driftReloadTimer > 0) unit.driftReloadTimer = Math.max(0, unit.driftReloadTimer - dt);
      if (unit.stunTimer > 0) { unit.stunTimer = Math.max(0, unit.stunTimer - dt); continue; }
      if (unit.webTimer > 0) unit.webTimer = Math.max(0, unit.webTimer - dt);

      if (unit.synergyRegenPct > 0 && unit.hp < unit.maxHp) {
        unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * unit.synergyRegenPct * dt);
      }

      unit.skillMaxCd = this.getUnitSkillMaxCd(cell, unit);
      unit.skillTimer = Math.max(0, (unit.skillTimer || 0) - dt);
      unit.skillChargeRatio = this.getUnitSkillChargeRatio(unit);
      if (unit.skillTimer <= 0 && this.enemies.length > 0) {
        var cfg = Config.FOODS[unit.id];
        var tankNear = cfg.culinaryRole === 'staple_tank' && this.isCellNearPath(cell.row, cell.col);
        unit.skillTimer = unit.skillMaxCd;
        unit.skillCastFlash = 0.55;
        unit.skillChargeRatio = 1.0;
        var skillCcMult = cfg.culinaryRole === 'flavor_support' ? 1.15 : 1.0;
        var sPos = getCellCenter(cell.row, cell.col);
        this.addFloatingText(sPos.x, sPos.y - 54, SKILL_CAST_LABELS[unit.id] || '大招释放!', '#FEF08A', 20, false, 'skill');
        if (this.skillSpeechCooldown <= 0 && cfg.lines && cfg.lines.length > 0) {
          this.skillSpeechCooldown = 4.0;
          this.addSpeechBubble(sPos.x, sPos.y - 46, cfg.lines[Math.floor(this.rng() * cfg.lines.length)], 1.2);
        }
        if (unit.id === 'food_01') {
          this.teamHasteTimer = 5.0;
        } else if (unit.id === 'food_02') {
          unit.rapidFireTimer = 4.0;
        } else if (unit.id === 'food_03') {
          var posM = getCellCenter(cell.row, cell.col);
          if (unit.level >= 2 || this.buffs.milkteaLaser) {
            this.laserBeams.push({
              x: posM.x, y: posM.y - 30, col: cell.col,
              width: this.buffs.milkteaLaser ? 44 : 30,
              timer: 0.45, maxTimer: 0.45
            });
            for (var mlIdx = 0; mlIdx < this.enemies.length; mlIdx++) {
              var mle = this.enemies[mlIdx];
              if (Math.abs(mle.x - posM.x) < 95) {
                this._damageEnemy(mle, Config.getFoodAtk('food_03', unit.level) * (this.buffs.milkteaLaser ? 1.8 : 1.3), { sourceFoodId: 'food_03' });
                mle.slowTimer = Math.max(mle.slowTimer, 3.0 * skillCcMult);
                mle.slowPct = Math.max(mle.slowPct, 0.35 + this.buffs.slowBonusPct);
                mle.armorBreakTimer = 3.5 * skillCcMult;
              }
            }
          } else {
            for (var eIdx = 0; eIdx < this.enemies.length; eIdx++) {
              var en = this.enemies[eIdx];
              en.slowTimer = Math.max(en.slowTimer, 2.5 * skillCcMult);
              en.slowPct = Math.max(en.slowPct, 0.3 + this.buffs.slowBonusPct);
              en.armorBreakTimer = 3.0 * skillCcMult;
            }
          }
        } else if (unit.id === 'food_04') {
          var posB = getCellCenter(cell.row, cell.col);
          unit.hp = Math.min(unit.maxHp, unit.hp + 45 * unit.level);
          this.effects.push({ type: 'magic_circle', x: posB.x, y: posB.y + 12, radius: 58, timer: 0.45, maxTimer: 0.45 });
          this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_heal_heart', x: posB.x, y: posB.y - 16, size: 48, vy: -45, timer: 0.55, maxTimer: 0.55 });
          var tData = this.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
          var tLanes = (tData && tData.lanes) ? tData.lanes : null;
          var bestLane = null;
          var bestWpIdx = 0;
          var bestDist = 1e9;
          if (tLanes) {
            for (var tl = 0; tl < tLanes.length; tl++) {
              for (var tw = 0; tw < tLanes[tl].length - 1; tw++) {
                var dWp = Math.hypot(tLanes[tl][tw].x - posB.x, tLanes[tl][tw].y - posB.y);
                if (dWp < bestDist) {
                  bestDist = dWp;
                  bestLane = tLanes[tl];
                  bestWpIdx = tw;
                }
              }
            }
          }
          var mCount = 2 + this.buffs.extraMinions;
          for (var mi = 0; mi < mCount && this.minions.length < 12; mi++) {
            var spawnPt = bestLane ? bestLane[bestWpIdx] : { x: posB.x, y: posB.y - 36 };
            var mHp = Math.round((45 + unit.level * 20) * (1 + this.buffs.minionBoostPct) * (tankNear ? 1.25 : 1.0));
            this.minions.push({
              x: spawnPt.x + (mi - (mCount - 1) * 0.5) * 20,
              y: spawnPt.y + (mi % 2) * 10,
              waypoints: bestLane,
              wpIndex: Math.max(0, bestWpIdx - 1),
              hp: mHp,
              maxHp: mHp,
              atk: 6 + unit.level * 4,
              speed: Math.round(84 * (1 + this.buffs.minionBoostPct)),
              atkCd: 0,
              sourceFoodId: 'food_04',
              walkPhase: this.rng() * 6
            });
          }
        } else if (unit.id === 'food_05') {
          var posF = getCellCenter(cell.row, cell.col);
          var fTgt = this._findTargetForUnit(cell, unit);
          var fAng = fTgt ? Math.atan2(fTgt.y - posF.y, fTgt.x - posF.x) : (unit.aimAngle || -Math.PI * 0.5);
          this.flameBeams.push({
            x: posF.x + Math.cos(fAng) * 24,
            y: posF.y + Math.sin(fAng) * 24,
            angle: fAng,
            length: 280,
            width: 92 * (1 + this.buffs.flameWidthBonus),
            dps: Config.getFoodAtk('food_05', unit.level) * 2.2,
            sourceFoodId: 'food_05',
            tickCd: 0.25,
            timer: 2.2 + this.buffs.flameDurBonus,
            maxTimer: 2.2 + this.buffs.flameDurBonus
          });
          if (this.buffs.evoChiliSea && unit.level >= 3 && this.burnZones) {
            for (var cs = 1; cs <= 2; cs++) {
              if (this.burnZones.length < 10) {
                this.burnZones.push({
                  x: posF.x + Math.cos(fAng) * (95 * cs),
                  y: posF.y + Math.sin(fAng) * (95 * cs),
                  radius: 115,
                  dps: Config.getFoodAtk('food_05', unit.level) * 1.1,
                  sourceFoodId: 'food_05',
                  timer: 4.5,
                  maxTimer: 4.5,
                  tickCd: 0.35
                });
              }
            }
          }
        } else if (unit.id === 'food_06') {
          for (var ic = 0; ic < this.enemies.length; ic++) {
            this.enemies[ic].slowTimer = Math.max(this.enemies[ic].slowTimer, 2.5 * skillCcMult);
            this.enemies[ic].slowPct = Math.max(this.enemies[ic].slowPct, 0.4);
            if (!this.enemies[ic].isBoss) this.enemies[ic].freezeTimer = Math.max(this.enemies[ic].freezeTimer, 1.0 * skillCcMult);
          }
          this.emit('freeze');
        } else if (unit.id === 'food_11') {
          var posC = getCellCenter(cell.row, cell.col);
          this.effects.push({ type: 'heart_wave', x: posC.x, y: posC.y, radius: 130, timer: 0.45, maxTimer: 0.45 });
          this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_heal_heart', x: posC.x, y: posC.y - 18, size: 54, vy: -50, timer: 0.65, maxTimer: 0.65 });
          this.getBoardUnits().forEach(function (bu) { bu.unit.hp = Math.min(bu.unit.maxHp, bu.unit.hp + 30); });
        } else if (unit.id === 'food_13' && this.minions.length < 12) {
          var posSh = getCellCenter(cell.row, cell.col);
          var tDataSh = this.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
          var tLanesSh = (tDataSh && tDataSh.lanes) ? tDataSh.lanes : null;
          var shLane = tLanesSh ? tLanesSh[0] : null;
          var shHp = Math.round((50 + unit.level * 22) * (1 + this.buffs.minionBoostPct) * (tankNear ? 1.25 : 1.0));
          this.minions.push({
            x: posSh.x,
            y: posSh.y - 24,
            waypoints: shLane,
            wpIndex: 0,
            hp: shHp,
            maxHp: shHp,
            atk: 8 + unit.level * 5,
            speed: Math.round(92 * (1 + this.buffs.minionBoostPct)),
            atkCd: 0,
            sourceFoodId: 'food_13',
            walkPhase: this.rng() * 6
          });
        } else if (unit.id === 'food_18' && this.enemies.length > 0) {
          var posOy = getCellCenter(cell.row, cell.col);
          this.laserBeams.push({
            x: posOy.x, y: posOy.y - 30, col: cell.col,
            width: 38,
            timer: 0.45, maxTimer: 0.45
          });
          for (var oyIdx = 0; oyIdx < this.enemies.length; oyIdx++) {
            var oye = this.enemies[oyIdx];
            if (Math.abs(oye.x - posOy.x) < 95) {
              var oyMult = (oye.isBoss || oye.shield > 0) ? 1.45 : 1.0;
              this._damageEnemy(oye, Config.getFoodAtk('food_18', unit.level) * 1.35 * oyMult, { sourceFoodId: 'food_18' });
            }
          }
        }
      }

      var slotAspdBonus = cell.buffType === 'aspd' ? 0.25 : 0;
      var railAspdBonus = cell.isSlider ? (cell.railAspdBonus || 0.15) : 0;
      var uSkinId = (NS.Storage && NS.Storage.getEquippedFoodSkin) ? NS.Storage.getEquippedFoodSkin(unit.id) : 'default';
      var uSkinAspd = (Config.FOOD_SKIN_THEME_MAP && Config.FOOD_SKIN_THEME_MAP[uSkinId] && Config.FOOD_SKIN_THEME_MAP[uSkinId].aspdBonus) || 0;
      var affixAspdBonus = (this.endlessAffix && this.endlessAffix.teamAspdBonus) ? this.endlessAffix.teamAspdBonus : 0;
      var aspdMult = 1 +
        this.buffs.teamAspdBonus +
        affixAspdBonus +
        unit.synergyAspdBonus +
        unit.cakeAspdBonus +
        slotAspdBonus +
        railAspdBonus +
        uSkinAspd +
        (this.teamHasteTimer > 0 ? 0.15 : 0) +
        (this.wokHeiTimer > 0 ? 0.8 : 0) +
        (unit.rapidFireTimer > 0 ? 1.0 : 0) +
        (unit.dodgeFrenzyTimer > 0 ? 0.25 : 0) +
        (unit.driftReloadTimer > 0 ? 0.20 : 0) -
        (unit.webTimer > 0 ? 0.3 : 0);
      unit.lastAspdMult = aspdMult;
      var effectiveAspd = Config.getFoodAspd(unit.id, unit.level) * Math.max(0.3, aspdMult);

      unit.atkTimer -= dt;
      if (unit.atkTimer <= 0) {
        var target = this._findTargetForUnit(cell, unit);
        if (target) {
          unit.atkTimer = 1 / Math.max(0.2, effectiveAspd);
          this._fireUnit(cell, unit, target);
        } else {
          unit.atkTimer = 0.1;
        }
      }
    }

    // Update projectiles
    for (var p = this.projectiles.length - 1; p >= 0; p--) {
      var proj = this.projectiles[p];
      proj.trail.push({ x: proj.x, y: proj.y });
      if (proj.trail.length > 5) proj.trail.shift();
      proj.angle += dt * 14;

      var tgt = null;
      for (var k = 0; k < this.enemies.length; k++) {
        if (this.enemies[k].uid === proj.targetUid && !this.enemies[k]._dead) { tgt = this.enemies[k]; break; }
      }
      if (tgt) { proj.targetX = tgt.x; proj.targetY = tgt.y; }

      var dx = proj.targetX - proj.x;
      var dy = proj.targetY - proj.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var step = proj.speed * dt;
      if (dist > 0.001) proj.flightAngle = Math.atan2(dy, dx);
      if (proj.arcHeight > 0 && proj.startX !== undefined) {
        var totalArcDist = Math.max(1, Math.hypot(proj.targetX - proj.startX, proj.targetY - proj.startY));
        proj.arcProgress = clamp(1 - dist / totalArcDist, 0, 1);
      }

      if (dist <= step + 14) {
        if (proj.splashRadius > 0) {
          this._pushEffect({
            type: proj.foodId === 'food_12' ? 'durian_boom' : 'splash',
            x: proj.targetX, y: proj.targetY, radius: proj.splashRadius * 0.65, timer: 0.22, maxTimer: 0.22
          });
          if (proj.foodId === 'food_12') this.triggerShake(0.16, 4.5, 0, 1);
          this._spawnParticles(proj.targetX, proj.targetY, proj.foodId === 'food_12' ? '#84CC16' : '#FB923C', 6, 135, { additive: true, life: 0.22 });
          var splashSq = proj.splashRadius * proj.splashRadius;
          for (var sIdx = 0; sIdx < this.enemies.length; sIdx++) {
            var se = this.enemies[sIdx];
            if (se._dead) continue;
            var sdSq = distSq(se.x, se.y, proj.targetX, proj.targetY);
            if (sdSq <= splashSq) {
              var sDist = Math.max(1, Math.sqrt(sdSq));
              this._damageEnemy(se, proj.dmg * (sdSq < 2025 ? 1 : 0.7), {
                isCrit: proj.isCrit, extraCritDmg: proj.extraCritDmg, meltRatio: proj.meltRatio,
                killGoldBonus: proj.killGoldBonus, isSplash: true, projType: proj.projType, sourceFoodId: proj.foodId,
                hitDirX: (se.x - proj.targetX) / sDist, hitDirY: (se.y - proj.targetY) / sDist
              });
              if (proj.stunDur > 0) se.stunTimer = Math.max(se.stunTimer, proj.stunDur);
            }
          }
          if (proj.bounceLeft > 0) {
            proj.hitUids[proj.targetUid] = true;
            var nextBounce = null;
            var bestBDSq = 360 * 360;
            for (var nb = 0; nb < this.enemies.length; nb++) {
              var bCand = this.enemies[nb];
              if (!bCand._dead && !proj.hitUids[bCand.uid]) {
                var bdSq = distSq(bCand.x, bCand.y, proj.x, proj.y);
                if (bdSq < bestBDSq) { bestBDSq = bdSq; nextBounce = bCand; }
              }
            }
            if (nextBounce) {
              proj.bounceLeft -= 1;
              proj.targetUid = nextBounce.uid;
              proj.targetX = nextBounce.x;
              proj.targetY = nextBounce.y;
              continue;
            }
          }
        } else if (tgt) {
          this._pushEffect({
            type: 'impact_ring',
            x: tgt.x, y: tgt.y,
            color: proj.projType === 'ice' ? '#38BDF8' : (proj.projType === 'flame' ? '#EF4444' : '#FACC15'),
            radius: 42, timer: 0.22, maxTimer: 0.22
          });
          this._spawnParticles(tgt.x, tgt.y, proj.projType === 'ice' ? '#7DD3FC' : (proj.projType === 'flame' ? '#F97316' : '#FEF08A'), 5, 135, true);
          this._damageEnemy(tgt, proj.dmg, {
            isCrit: proj.isCrit, extraCritDmg: proj.extraCritDmg, meltRatio: proj.meltRatio,
            killGoldBonus: proj.killGoldBonus, isBurn: proj.burnDps > 0, projType: proj.projType,
            unitLevel: proj.unitLevel, armorBreak: proj.armorBreak, shieldMult: proj.shieldMult,
            sourceFoodId: proj.foodId,
            hitDirX: dist > 0.01 ? (dx / dist) : 0, hitDirY: dist > 0.01 ? (dy / dist) : -1
          });
          if (proj.knockback > 0) this._pushEnemyBackAlongPath(tgt, proj.knockback);
          if (proj.poisonRadius > 0 && this.poisonZones && this.poisonZones.length < 8) {
            this.poisonZones.push({ x: tgt.x, y: tgt.y, radius: proj.poisonRadius, dps: proj.dmg * 0.65, sourceFoodId: proj.foodId, timer: 3.5, maxTimer: 3.5, tickCd: 0.4 });
          }
          if (proj.splitCount > 0) {
            var sc = proj.splitCount;
            for (var spIdx = 0; spIdx < sc; spIdx++) {
              var sAng = (spIdx / sc) * Math.PI * 2;
              this._pushProjectile({
                x: proj.x, y: proj.y, startX: proj.x, startY: proj.y, trail: [],
                angle: sAng, flightAngle: sAng, unitLevel: proj.unitLevel, arcHeight: 36,
                targetUid: -1, targetX: proj.x + Math.cos(sAng) * 75, targetY: proj.y + Math.sin(sAng) * 75,
                speed: 420, foodId: proj.foodId, projType: proj.projType, dmg: proj.dmg * 0.35,
                splashRadius: 65, bounceLeft: 0, projScale: 0.68, hitUids: {}, pierceLeft: 0,
                burnDps: 0, freezeChance: 0, slowPct: 0, slowDur: 0, stunDur: 0.2
              });
            }
          }
          if (proj.boomerang && !proj.returning) {
            proj.returning = true;
            proj.targetUid = -1;
            proj.targetX = proj.startX;
            proj.targetY = proj.startY;
            proj.dmg = proj.dmg * (proj.unitLevel >= 4 ? 1.7 : 0.85);
            continue;
          }
          if (proj.projType === 'boba') this._spawnParticles(tgt.x, tgt.y, '#D97706', 5, 90);
          if (proj.projType === 'flame') this._spawnParticles(tgt.x, tgt.y, '#EF4444', 6, 95);
          if (proj.projType === 'ice') this._spawnParticles(tgt.x, tgt.y, '#38BDF8', 6, 95);

          if (proj.slowPct > 0 || proj.skinSlowPct > 0) {
            tgt.slowTimer = Math.max(tgt.slowTimer, Math.max(proj.slowDur || 0, proj.skinSlowDur || 0));
            tgt.slowPct = Math.max(tgt.slowPct, Math.max(proj.slowPct || 0, proj.skinSlowPct || 0));
          }
          if (proj.skinChainShockPct > 0) {
            var shockTarget = null, shockBestSq = 120 * 120;
            for (var shi = 0; shi < this.enemies.length; shi++) {
              var she = this.enemies[shi];
              if (!she._dead && she.uid !== tgt.uid) {
                var shSq = distSq(she.x, she.y, tgt.x, tgt.y);
                if (shSq < shockBestSq) { shockBestSq = shSq; shockTarget = she; }
              }
            }
            if (shockTarget) {
              this._spawnParticles(shockTarget.x, shockTarget.y, '#22D3EE', 4, 110, true);
              this._damageEnemy(shockTarget, proj.dmg * proj.skinChainShockPct, { isSplash: true, sourceFoodId: proj.foodId });
            }
          }
          if (proj.burnDps > 0 || this.buffs.teamBurnDps > 0) {
            tgt.burnStacks = Math.min(3, tgt.burnStacks + 1);
            tgt.burnDps = Math.max(tgt.burnDps, proj.burnDps + this.buffs.teamBurnDps) * (1 + this.buffs.burnBonusPct);
            tgt.burnTimer = 3.0 + this.buffs.burnDurationBonus;
            tgt.burnSourceId = proj.foodId;
          }
          var fChance = proj.freezeChance + this.buffs.freezeChanceBonus;
          if (fChance > 0 && this.rng() < fChance) {
            tgt.freezeTimer = Math.max(tgt.freezeTimer, 1.0);
            this.emit('freeze');
          }
          // Noodle pierce
          if (proj.pierceLeft > 0) {
            for (var np = 0; np < this.enemies.length && proj.pierceLeft > 0; np++) {
              var ne = this.enemies[np];
              if (!ne._dead && ne.uid !== tgt.uid && ne.col === tgt.col) {
                this._damageEnemy(ne, proj.dmg * 0.75, { isCrit: false, killGoldBonus: proj.killGoldBonus, sourceFoodId: proj.foodId });
                proj.pierceLeft--;
              }
            }
          }
          if (proj.bounceLeft > 0) {
            proj.hitUids[proj.targetUid] = true;
            var nextBoba = null;
            var bestBBSq = 260 * 260;
            for (var nbb = 0; nbb < this.enemies.length; nbb++) {
              var bCandB = this.enemies[nbb];
              if (!bCandB._dead && !proj.hitUids[bCandB.uid]) {
                var bdbSq = distSq(bCandB.x, bCandB.y, proj.x, proj.y);
                if (bdbSq < bestBBSq) { bestBBSq = bdbSq; nextBoba = bCandB; }
              }
            }
            if (nextBoba) {
              proj.bounceLeft -= 1;
              proj.targetUid = nextBoba.uid;
              proj.targetX = nextBoba.x;
              proj.targetY = nextBoba.y;
              continue;
            }
          }
        }
        this.projectiles.splice(p, 1);
      } else {
        proj.x += (dx / dist) * step;
        proj.y += (dy / dist) * step;
      }
    }

    // Update enemies
    for (var e = this.enemies.length - 1; e >= 0; e--) {
      var enemy = this.enemies[e];
      if (enemy._dead || enemy.hp <= 0) { this.enemies.splice(e, 1); continue; }

      if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      if (enemy.hitJoltTimer > 0) {
        enemy.hitJoltTimer = Math.max(0, enemy.hitJoltTimer - dt);
        if (enemy.hitJoltTimer === 0) { enemy.hitJoltX = 0; enemy.hitJoltY = 0; }
      }
      if (enemy.hitSquash > 0) enemy.hitSquash = Math.max(0, enemy.hitSquash - dt);
      if (enemy.hitKnockCd > 0) enemy.hitKnockCd = Math.max(0, enemy.hitKnockCd - dt);
      if (enemy.moveVfxCd > 0) enemy.moveVfxCd = Math.max(0, enemy.moveVfxCd - dt);
      if (enemy.sweatCd > 0) enemy.sweatCd = Math.max(0, enemy.sweatCd - dt);
      if (enemy.biteCd > 0) enemy.biteCd = Math.max(0, enemy.biteCd - dt);
      if (enemy.elemVfxCd > 0) enemy.elemVfxCd = Math.max(0, enemy.elemVfxCd - dt);
      if (enemy.spawnPopTimer > 0) enemy.spawnPopTimer = Math.max(0, enemy.spawnPopTimer - dt);
      if (enemy.hitKnockX) {
        enemy.x += enemy.hitKnockX * dt * 12;
        enemy.hitKnockX *= Math.max(0, 1 - dt * 14);
        if (Math.abs(enemy.hitKnockX) < 0.08) enemy.hitKnockX = 0;
      }
      if (enemy.hitKnockY) {
        enemy.y += enemy.hitKnockY * dt * 12;
        enemy.hitKnockY *= Math.max(0, 1 - dt * 14);
        if (Math.abs(enemy.hitKnockY) < 0.08) enemy.hitKnockY = 0;
      }
      if (enemy.lagHp === undefined) enemy.lagHp = enemy.hp;
      else enemy.lagHp += (enemy.hp - enemy.lagHp) * Math.min(1, dt * 6);
      if (enemy.flatTimer > 0) enemy.flatTimer = Math.max(0, enemy.flatTimer - dt);
      if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
      if (enemy.freezeTimer > 0) enemy.freezeTimer = Math.max(0, enemy.freezeTimer - dt);
      if (enemy.stunTimer > 0) enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      if (enemy.armorBreakTimer > 0) enemy.armorBreakTimer = Math.max(0, enemy.armorBreakTimer - dt);
      if (enemy.spiceVulnTimer > 0) enemy.spiceVulnTimer = Math.max(0, enemy.spiceVulnTimer - dt);
      if (enemy.dashTimer > 0) enemy.dashTimer = Math.max(0, enemy.dashTimer - dt);

      if (enemy.burnTimer > 0) {
        enemy.burnTimer -= dt;
        this._damageEnemy(enemy, enemy.burnDps * enemy.burnStacks * dt, { silentNumber: true, isBurn: true, sourceFoodId: enemy.burnSourceId || 'food_05' });
        if (enemy._dead || enemy.hp <= 0) { this.enemies.splice(e, 1); continue; }
      }

      // Enemy & Boss active skills
      if (enemy.freezeTimer <= 0 && enemy.stunTimer <= 0) {
        enemy.abilityCd -= dt;
        if (enemy.abilityCd <= 0) {
          if (enemy.id === 'cat' || enemy.id === 'boss_cat' || enemy.id === 'stray_dog' || enemy.id === 'boss_dog') {
            enemy.abilityCd = enemy.isBoss ? 7.5 : 9.0;
            var boardU = this.getBoardUnits();
            if (boardU.length > 0) {
              boardU.sort(function (a, b) { return b.unit.level - a.unit.level; });
              var pCell = boardU[0].cell;
              var pUnit = boardU[0].unit;
              var cPos = getCellCenter(pCell.row, pCell.col);
              this.hazardTelegraphs.push({ cellIdx: pCell.index, unitUid: pUnit.uid, enemyUid: enemy.uid, kind: 'pounce', timer: 1.5, maxTimer: 1.5 });
              this.addFloatingText(cPos.x, cPos.y - 42, '⚠️ 快拖走!', '#FB7185', 22, true);
            }
          } else if (enemy.id === 'spider') {
            enemy.abilityCd = 8.0;
            var colCell = (this.cells[enemy.col] && this.cells[enemy.col].unit) ? this.cells[enemy.col] : null;
            if (!colCell) {
              for (var sci = 0; sci < this.cells.length; sci++) {
                if (this.cells[sci] && this.cells[sci].unit) { colCell = this.cells[sci]; break; }
              }
            }
            var colUnit = colCell && colCell.unit;
            if (colUnit) {
              var sPos = getCellCenter(colCell.row, colCell.col);
              this.hazardTelegraphs.push({ cellIdx: colCell.index, unitUid: colUnit.uid, enemyUid: enemy.uid, kind: 'web', timer: 1.5, maxTimer: 1.5 });
              this.addFloatingText(sPos.x, sPos.y - 42, '⚠️ 快拖走!', '#C084FC', 22, true);
            }
          } else if (enemy.id === 'boss_octopus') {
            enemy.abilityCd = 7.0;
            this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_ink', x: enemy.x, y: enemy.y + 40, size: 92, timer: 0.65, maxTimer: 0.65 });
            this.emit('enemyAttack', 'ink');
          } else if (enemy.id === 'mosquito') {
            enemy.abilityCd = 4.0;
            enemy.hp = Math.min(enemy.maxHp, enemy.hp + 6);
          } else if (enemy.id === 'hedgehog') {
            enemy.abilityCd = 6.0;
            enemy.dashTimer = 1.4;
          } else if (enemy.isBoss) {
            enemy.abilityCd = 7.5;
            var bossMinionMap = {
              boss_cockroach: 'cockroach',
              boss_fly: 'fly',
              boss_cat: 'cat',
              boss_dog: 'stray_dog',
              boss_seagull: 'seagull',
              boss_gourmet_king: 'hamster_roll'
            };
            var minion = bossMinionMap[enemy.id] || 'rat';
            this._spawnEnemy(minion, clamp(enemy.col - 1, 0, 3));
            this._spawnEnemy(minion, clamp(enemy.col + 1, 0, 3));
            this.addFloatingText(enemy.x, enemy.y - 60, '召唤小弟!', '#EF4444', 26);
          } else {
            enemy.abilityCd = 99;
          }
        }
        if (enemy.isBoss || enemy.isElite) {
          if (enemy.chargeTimer > 0) {
            enemy.chargeTimer -= dt;
            if (enemy.chargeTimer <= 0) {
              enemy.chargeTimer = 0;
              enemy.chargeCd = enemy.isBoss ? 14.0 : 16.0;
              enemy.dashTimer = enemy.isBoss ? 2.0 : 2.2;
              this.addFloatingText(enemy.x, enemy.y - 60, enemy.isBoss ? '💥 震荡冲锋!' : '加速冲刺!', '#EF4444', 26, true);
              if (enemy.isBoss) {
                var fUnits = this.getBoardUnits();
                fUnits.sort(function (a, b) { return b.cell.row - a.cell.row; });
                for (var fi = 0; fi < Math.min(2, fUnits.length); fi++) {
                  fUnits[fi].unit.stunTimer = Math.max(fUnits[fi].unit.stunTimer || 0, 2.5);
                }
              }
            }
          } else {
            enemy.chargeCd -= dt;
            if (enemy.chargeCd <= 0) {
              enemy.chargeTimer = enemy.chargeMax || 2.2;
              this.pushBanner('⚠️ 蓄力冲锋 · 拍锅铲打断！', '#EF4444', 2.2);
              this.addFloatingText(enemy.x, enemy.y - 64, '⚠️ 拍锅铲打断!', '#FEF08A', 24, true);
            }
          }
        }
      }

      if (enemy.freezeTimer > 0 || enemy.stunTimer > 0) continue;

      enemy.walkPhase += dt * 7;
      enemy.dustCd -= dt;
      var qMode = getQualityMode();
      if (enemy.flying) {
        if (enemy.moveVfxCd <= 0) {
          enemy.moveVfxCd = qMode === 'low' ? 1.1 : 0.6;
          this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_fly_feather', x: enemy.x, y: enemy.y, size: 34, vy: 28, timer: 0.45, maxTimer: 0.45 });
          this.emit('enemyWalk', 'fly', { x: enemy.x, y: enemy.y });
        }
      } else if (enemy.id === 'snail' || enemy.id === 'slime_oil') {
        if (enemy.moveVfxCd <= 0) {
          enemy.moveVfxCd = qMode === 'low' ? 0.95 : 0.55;
          this._pushEffect({ type: 'vfx_ground', imgKey: 'vfx_slime_trail', x: enemy.x, y: enemy.y + enemy.radius * 0.65, size: 42, timer: 1.4, maxTimer: 1.4 });
          this.emit('enemyWalk', 'slime', { x: enemy.x, y: enemy.y });
        }
      } else if (enemy.id === 'hedgehog' || enemy.id === 'hamster_roll') {
        if (enemy.moveVfxCd <= 0) {
          enemy.moveVfxCd = qMode === 'low' ? 0.9 : 0.5;
          this._pushEffect({ type: 'vfx_ground', imgKey: 'vfx_walk_dust', x: enemy.x, y: enemy.y + enemy.radius * 0.72, size: 36, timer: 0.35, maxTimer: 0.35 });
          this.emit('enemyWalk', 'roll', { x: enemy.x, y: enemy.y });
        }
      } else if (enemy.id === 'frog') {
        enemy._frogHopCd = (enemy._frogHopCd !== undefined ? enemy._frogHopCd : 0.6) - dt;
        if (enemy._frogHopCd <= 0) {
          enemy._frogHopCd = 1.2;
          enemy.hitBounce = Math.max(enemy.hitBounce || 0, 0.22);
          this._pushEffect({ type: 'vfx_ground', imgKey: 'vfx_walk_dust', x: enemy.x, y: enemy.y + enemy.radius * 0.72, size: 34, timer: 0.32, maxTimer: 0.32 });
          this.emit('frogBoing', { x: enemy.x, y: enemy.y });
        }
      } else if (enemy.dustCd <= 0) {
        enemy.dustCd = qMode === 'medium' ? 0.85 : 0.48;
        if (qMode !== 'low') {
          this._pushEffect({ type: 'vfx_ground', imgKey: 'vfx_walk_dust', x: enemy.x, y: enemy.y + enemy.radius * 0.72, size: 32, timer: 0.35, maxTimer: 0.35 });
          this._spawnParticles(enemy.x, enemy.y + enemy.radius * 0.7, 'rgba(226, 232, 240, 0.85)', 1, 35, false);
        }
        this.emit('enemyWalk', 'ground', { x: enemy.x, y: enemy.y });
      }
      if ((enemy.carryingSnackIdx >= 0 || enemy.id === 'crow') && enemy.sweatCd <= 0) {
        enemy.sweatCd = 0.7;
        this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_steal_sweat', x: enemy.x + enemy.radius * 0.45, y: enemy.y - enemy.radius * 0.85, size: 30, vy: -24, timer: 0.55, maxTimer: 0.55 });
      }
      var moveSpeed = enemy.speed;
      if (enemy.conveyorTimer > 0) {
        enemy.conveyorTimer = Math.max(0, enemy.conveyorTimer - dt);
        moveSpeed *= 1.35;
      }
      if (enemy.slowTimer > 0) moveSpeed = Math.max(24, moveSpeed * (1 - clamp(enemy.slowPct, 0, 0.7)));
      if (enemy.dashTimer > 0) moveSpeed *= 2.1;

      var terrainMove = this.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[this.chapter]);
      if (enemy.carryingSnackIdx >= 0) {
        var useRescuePace = enemy.isBoss || (this.mode === 'campaign' && this.levelId >= 11);
        var retSpeed = useRescuePace ? Math.max(48, moveSpeed * 0.65) : Math.max(68, moveSpeed * 0.85);
        if (enemy.waypoints && enemy.waypoints.length > 0 && enemy.wpIndex >= 0) {
          var retIdx = Math.min(enemy.waypoints.length - 1, enemy.wpIndex);
          var retWp = enemy.waypoints[retIdx];
          var rdx = retWp.x - enemy.x;
          var rdy = retWp.y - enemy.y;
          var rdist = Math.sqrt(rdx * rdx + rdy * rdy);
          var rStep = retSpeed * dt;
          if (rdist <= rStep + 6) {
            enemy.x = retWp.x;
            enemy.y = retWp.y;
            enemy.wpIndex = retIdx - 1;
          } else {
            enemy.x += (rdx / rdist) * rStep;
            enemy.y += (rdy / rdist) * rStep;
          }
          enemy.pathProgress = Math.max(0, (enemy.pathProgress || 0) - rStep);
          if (enemy.wpIndex < 0) enemy.y -= retSpeed * dt;
        } else {
          enemy.y -= retSpeed * dt;
        }
        if (enemy.y <= Config.LAYOUT.ESCAPE_Y) {
          var lostSnack = this.snacks[enemy.carryingSnackIdx];
          if (lostSnack) lostSnack.state = 'lost';
          this.enemies.splice(e, 1);
          this.emit('steal');
          this._checkLoseCondition();
          continue;
        }
      } else {
        var blocked = false;
        if (!enemy.flying) {
          var blockSq = 58 * 58;
          for (var bIdx = 0; bIdx < this.cells.length; bIdx++) {
            var blockCell = this.cells[bIdx];
            if (blockCell && blockCell.unit && blockCell.unit.id === 'food_04') {
              var bPos = getCellCenter(blockCell.row, blockCell.col);
              if (distSq(enemy.x, enemy.y, bPos.x, bPos.y) <= blockSq) {
                blocked = true;
                blockCell.unit.hp -= 18 * dt;
                if (enemy.biteCd <= 0) {
                  enemy.biteCd = 0.65;
                  this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_bite', x: bPos.x, y: bPos.y, size: 58, timer: 0.32, maxTimer: 0.32 });
                  this.emit('enemyAttack', 'chomp');
                }
                if (blockCell.unit.hp <= 0) { blockCell.unit = null; this.recomputeSynergies(true); }
                break;
              }
            }
          }
        }
        if (!blocked) {
          if (enemy.waypoints && enemy.wpIndex < enemy.waypoints.length) {
            var wp = enemy.waypoints[enemy.wpIndex];
            var wdx = wp.x - enemy.x;
            var wdy = wp.y - enemy.y;
            var wdist = Math.sqrt(wdx * wdx + wdy * wdy);
            var stepDist = moveSpeed * dt;
            enemy.pathProgress = (enemy.pathProgress || 0) + stepDist;
            if (wdist <= stepDist + 6) {
              enemy.x = wp.x;
              enemy.y = wp.y;
              enemy.wpIndex++;
            } else {
              var targetAng = Math.atan2(wdy, wdx);
              enemy.moveAngle = enemy.moveAngle !== undefined ? (enemy.moveAngle + (targetAng - enemy.moveAngle) * Math.min(1, dt * 12)) : targetAng;
              enemy.x += (wdx / wdist) * stepDist;
              enemy.y += (wdy / wdist) * stepDist;
            }
            enemy.pathRatio = clamp((enemy.pathProgress || 0) / Math.max(1, enemy.totalLaneDist || 836), 0, 1);
            enemy.col = clamp(Math.floor((enemy.x - Config.GRID.START_X) / Config.GRID.CELL_W), 0, Config.GRID.COLS - 1);
          } else {
            enemy.y += moveSpeed * dt;
            enemy.pathProgress = (enemy.pathProgress || 0) + moveSpeed * dt;
          }
        }

        // Special tile effects (frost / spice / oil / conveyor / teleport)
        if (enemy._oilSfxCd > 0) enemy._oilSfxCd = Math.max(0, enemy._oilSfxCd - dt);
        if (terrainMove && terrainMove.specialTiles && terrainMove.specialTiles.length > 0 && !enemy.flying) {
          for (var stIdx = 0; stIdx < terrainMove.specialTiles.length; stIdx++) {
            var stTile = terrainMove.specialTiles[stIdx];
            if (Math.abs(enemy.x - stTile.x) <= 44 && Math.abs(enemy.y - stTile.y) <= 38) {
              if (stTile.type === 'tile_frost_pad') {
                enemy.slowTimer = Math.max(enemy.slowTimer, 0.5);
                enemy.slowPct = Math.max(enemy.slowPct, 0.30);
              } else if (stTile.type === 'tile_spice_pad') {
                enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, 0.5);
                enemy.spiceVulnTimer = Math.max(enemy.spiceVulnTimer || 0, 0.6);
              } else if (stTile.type === 'tile_oil_slick') {
                enemy.slowTimer = Math.max(enemy.slowTimer, 0.5);
                enemy.slowPct = Math.max(enemy.slowPct, 0.25);
                enemy.spiceVulnTimer = Math.max(enemy.spiceVulnTimer || 0, 0.6);
                if (!enemy._oilSfxCd || enemy._oilSfxCd <= 0) {
                  enemy._oilSfxCd = 1.6;
                  this.emit('oilSplash');
                }
              } else if (stTile.type === 'tile_conveyor') {
                enemy.conveyorTimer = 0.25;
              } else if (stTile.type === 'tile_teleport_a' && !enemy.warped) {
                var destTile = null;
                for (var dtIdx = 0; dtIdx < terrainMove.specialTiles.length; dtIdx++) {
                  var candTile = terrainMove.specialTiles[dtIdx];
                  if (candTile.type === 'tile_teleport_b') {
                    if (stTile.pairId !== undefined && candTile.pairId === stTile.pairId) { destTile = candTile; break; }
                    if (!destTile) destTile = candTile;
                  }
                }
                if (destTile) {
                  enemy.warped = true;
                  enemy.x = destTile.x;
                  enemy.y = destTile.y;
                  if (enemy.waypoints && enemy.waypoints.length > 1) {
                    var bestWp = enemy.wpIndex;
                    var bestWpDist = 1e9;
                    for (var wi = 0; wi < enemy.waypoints.length; wi++) {
                      var dw = Math.hypot(enemy.waypoints[wi].x - destTile.x, enemy.waypoints[wi].y - destTile.y);
                      if (dw < bestWpDist) { bestWpDist = dw; bestWp = wi; }
                    }
                    enemy.wpIndex = Math.min(enemy.waypoints.length - 1, bestWp + 1);
                  }
                  this._pushEffect({ type: 'impact_ring', x: destTile.x, y: destTile.y, color: '#A855F7', radius: 64, timer: 0.35, maxTimer: 0.35 });
                  this.emit('portalWarp');
                }
              }
            }
          }
        }

        // Chapter 4 delivery locker tunnel mechanic
        if (terrainMove && terrainMove.tunnel) {
          var tun = terrainMove.tunnel;
          var insideTun = enemy.x >= tun.minX && enemy.x <= tun.maxX && enemy.y >= tun.minY && enemy.y <= tun.maxY;
          if (insideTun) {
            enemy.inTunnel = true;
          } else if (enemy.inTunnel) {
            enemy.inTunnel = false;
            if (!enemy.tunnelExited) {
              enemy.tunnelExited = true;
              enemy.dashTimer = Math.max(enemy.dashTimer, 1.2);
            }
          }
        }

        if (enemy.y >= Config.LAYOUT.SNACK_LINE_Y - 6 || (enemy.waypoints && enemy.wpIndex >= enemy.waypoints.length)) {
          var grabIdx = -1;
          for (var sn = 0; sn < this.snacks.length; sn++) {
            if (this.snacks[sn].state === 'intact') { grabIdx = sn; break; }
          }
          if (grabIdx >= 0) {
            this.snacks[grabIdx].state = 'carried';
            enemy.carryingSnackIdx = grabIdx;
            enemy.inTunnel = false;
            if (enemy.waypoints && enemy.waypoints.length > 1) {
              enemy.wpIndex = enemy.waypoints.length - 2;
            }
            var stoleSnack = this.snacks[grabIdx];
            this._spawnParticles(stoleSnack.x, stoleSnack.y, '#E0F2FE', 10, 140, true);
            this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_enemy_bite', x: enemy.x, y: enemy.y + 18, size: 64, timer: 0.38, maxTimer: 0.38 });
            this._pushEffect({ type: 'vfx_sprite', imgKey: 'vfx_steal_sweat', x: enemy.x + 18, y: enemy.y - 28, size: 34, vy: -24, timer: 0.55, maxTimer: 0.55 });
            this.emit('enemyAttack', 'chomp');
            this.addFloatingText(enemy.x, enemy.y - 35, '夜宵被叼走了!', '#EF4444', 28);
            this.emit('steal');
          } else {
            enemy.y = Config.LAYOUT.SNACK_LINE_Y;
          }
        }
      }
    }

    // Update Baozi mini-bun minions
    for (var mn = this.minions.length - 1; mn >= 0; mn--) {
      var m = this.minions[mn];
      m.walkPhase += dt * 10;
      if (m.atkCd > 0) m.atkCd -= dt;
      var blocker = null;
      var bunBlockSq = 48 * 48;
      for (var me = 0; me < this.enemies.length; me++) {
        var enM = this.enemies[me];
        if (!enM._dead && !enM.flying && distSq(enM.x, enM.y, m.x, m.y) < bunBlockSq) {
          blocker = enM;
          break;
        }
      }
      if (blocker) {
        if (m.atkCd <= 0) {
          m.atkCd = 0.65;
          this._damageEnemy(blocker, m.atk, { sourceFoodId: m.sourceFoodId || 'food_04' });
        }
        m.hp -= 16 * dt;
        if (blocker.carryingSnackIdx < 0) this._pushEnemyBackAlongPath(blocker, 10 * dt);
      } else if (m.waypoints && m.wpIndex >= 0) {
        var mWp = m.waypoints[m.wpIndex];
        var mdx = mWp.x - m.x;
        var mdy = mWp.y - m.y;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        var mstep = m.speed * dt;
        if (mdist <= mstep + 6) {
          m.x = mWp.x;
          m.y = mWp.y;
          m.wpIndex--;
        } else {
          m.x += (mdx / mdist) * mstep;
          m.y += (mdy / mdist) * mstep;
        }
      } else {
        m.y -= m.speed * dt;
      }
      if (m.hp <= 0 || m.y < Config.LAYOUT.ESCAPE_Y || (m.waypoints && m.wpIndex < 0)) {
        if (m.hp <= 0) {
          this._pushEffect({ type: 'impact_ring', x: m.x, y: m.y, color: '#FDE047', radius: 90, timer: 0.3, maxTimer: 0.3 });
          this._spawnParticles(m.x, m.y, '#FFFBEB', 8, 140, true);
          var boomSq = 95 * 95;
          for (var kb = 0; kb < this.enemies.length; kb++) {
            var kbe = this.enemies[kb];
            if (!kbe._dead && distSq(kbe.x, kbe.y, m.x, m.y) <= boomSq) {
              if (kbe.carryingSnackIdx < 0) this._pushEnemyBackAlongPath(kbe, 90);
              kbe.stunTimer = Math.max(kbe.stunTimer, 0.6 + this.buffs.minionStunBonus);
              this._damageEnemy(kbe, m.atk * 1.5, { sourceFoodId: m.sourceFoodId || 'food_04' });
            }
          }
        }
        this.minions.splice(mn, 1);
      }
    }

    // Update Chili flame beams & Milk-tea laser beams
    for (var fb = this.flameBeams.length - 1; fb >= 0; fb--) {
      var beam = this.flameBeams[fb];
      beam.timer -= dt;
      beam.tickCd -= dt;
      if (beam.tickCd <= 0) {
        beam.tickCd = 0.25;
        var bAng = beam.angle !== undefined ? beam.angle : -Math.PI * 0.5;
        var bCos = Math.cos(bAng), bSin = Math.sin(bAng);
        var bLen = beam.length || 280;
        for (var fei = 0; fei < this.enemies.length; fei++) {
          var fee = this.enemies[fei];
          if (fee._dead || fee.inTunnel) continue;
          var ex = fee.x - beam.x, ey = fee.y - beam.y;
          var along = ex * bCos + ey * bSin;
          var perp = Math.abs(-ex * bSin + ey * bCos);
          if (along >= -20 && along <= bLen && perp <= beam.width * 0.55) {
            var wasAlive = fee.hp > 0;
            this._damageEnemy(fee, beam.dps * 0.25, { isBurn: true, sourceFoodId: beam.sourceFoodId || 'food_05' });
            if (wasAlive && (fee._dead || fee.hp <= 0)) {
              beam.timer = Math.min(beam.maxTimer + 2.0, beam.timer + 0.6);
            }
          }
        }
      }
      if (beam.timer <= 0) this.flameBeams.splice(fb, 1);
    }
    for (var lb = this.laserBeams.length - 1; lb >= 0; lb--) {
      this.laserBeams[lb].timer -= dt;
      if (this.laserBeams[lb].timer <= 0) this.laserBeams.splice(lb, 1);
    }

    if (this.poisonZones) {
      for (var pz = this.poisonZones.length - 1; pz >= 0; pz--) {
        var zone = this.poisonZones[pz];
        zone.timer -= dt;
        zone.tickCd -= dt;
        if (zone.tickCd <= 0) {
          zone.tickCd = 0.4;
          var pSq = zone.radius * zone.radius;
          for (var pe = 0; pe < this.enemies.length; pe++) {
            var pen = this.enemies[pe];
            if (!pen._dead && distSq(pen.x, pen.y, zone.x, zone.y) <= pSq) {
              pen.armorBreakTimer = Math.max(pen.armorBreakTimer, 0.8);
              this._damageEnemy(pen, zone.dps * 0.4, { isBurn: true, isPoison: true, silentNumber: true, sourceFoodId: zone.sourceFoodId || 'food_16' });
            }
          }
        }
        if (zone.timer <= 0) this.poisonZones.splice(pz, 1);
      }
    }

    if (this.burnZones) {
      for (var bz = this.burnZones.length - 1; bz >= 0; bz--) {
        var bzone = this.burnZones[bz];
        bzone.timer -= dt;
        bzone.tickCd -= dt;
        if (bzone.tickCd <= 0) {
          bzone.tickCd = 0.35;
          var bSq = bzone.radius * bzone.radius;
          for (var be = 0; be < this.enemies.length; be++) {
            var ben = this.enemies[be];
            if (!ben._dead && distSq(ben.x, ben.y, bzone.x, bzone.y) <= bSq) {
              this._damageEnemy(ben, bzone.dps * 0.35, { isBurn: true, silentNumber: true, sourceFoodId: bzone.sourceFoodId || 'food_05' });
            }
          }
        }
        if (bzone.timer <= 0) this.burnZones.splice(bz, 1);
      }
    }

    for (var s = 0; s < this.snacks.length; s++) {
      var snack = this.snacks[s];
      if (snack.state === 'returning') {
        snack.returnT += dt * 2.2;
        if (snack.returnT >= 1) { snack.state = 'intact'; snack.returnT = 0; }
      }
    }

    for (var pt = this.particles.length - 1; pt >= 0; pt--) {
      var part = this.particles[pt];
      part.timer -= dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      if (part.timer <= 0) this.particles.splice(pt, 1);
    }
    for (var f = this.floatingTexts.length - 1; f >= 0; f--) {
      var ft = this.floatingTexts[f];
      ft.age += dt;
      ft.timer -= dt;
      ft.x += ft.vx * dt;
      ft.vy += ft.gravity * dt;
      ft.y = Math.min(960, ft.y + ft.vy * dt);
      if (ft.timer <= 0) this.floatingTexts.splice(f, 1);
    }
    for (var db = this.debris.length - 1; db >= 0; db--) {
      var dItem = this.debris[db];
      dItem.timer -= dt;
      dItem.x += dItem.vx * dt;
      dItem.vy += dItem.gravity * dt;
      dItem.y += dItem.vy * dt;
      dItem.rot += dItem.rotSpd * dt;
      if (dItem.timer <= 0) this.debris.splice(db, 1);
    }
    for (var ef = this.effects.length - 1; ef >= 0; ef--) {
      var eItem = this.effects[ef];
      eItem.timer -= dt;
      if (eItem.vx) eItem.x += eItem.vx * dt;
      if (eItem.vy) eItem.y += eItem.vy * dt;
      if (eItem.timer <= 0) this.effects.splice(ef, 1);
    }
    for (var fl = this.fleeingEnemies.length - 1; fl >= 0; fl--) {
      var fe = this.fleeingEnemies[fl];
      fe.timer -= dt;
      fe.x += fe.vx * dt;
      fe.vy += 420 * dt;
      fe.y += fe.vy * dt;
      fe.angle += fe.rotSpeed * dt;
      if (fe.timer <= 0) this.fleeingEnemies.splice(fl, 1);
    }
    for (var bn = this.banners.length - 1; bn >= 0; bn--) {
      this.banners[bn].timer -= dt;
      if (this.banners[bn].timer <= 0) this.banners.splice(bn, 1);
    }
    for (var sb = this.speechBubbles.length - 1; sb >= 0; sb--) {
      this.speechBubbles[sb].timer -= dt;
      if (this.speechBubbles[sb].timer <= 0) this.speechBubbles.splice(sb, 1);
    }
    if (this.tutorialV14 && this.tutorialV14.active && this.tutorialV14.step === 'synergy_hint' && this.tutorialV14.synergyAutoTimer > 0) {
      this.tutorialV14.synergyAutoTimer -= dt;
      if (this.tutorialV14.synergyAutoTimer <= 0) {
        this.ackTutorialSynergy();
      }
    }

    if (this.mode !== 'endless' && this.allWavesSpawned && this.enemies.length === 0 && this.slowMoTimer <= 0 && this.phase === 'PLAYING') {
      this.phase = 'WIN';
      this.emit('win', this.getSummary());
    }
  };

  BattleEngine.prototype._checkLoseCondition = function () {
    var remaining = 0;
    for (var i = 0; i < this.snacks.length; i++) {
      if (this.snacks[i].state !== 'lost') remaining++;
    }
    if (remaining === 0 && this.phase === 'PLAYING') {
      this.phase = 'FAIL';
      this.emit('fail', this.getSummary());
    }
  };

  BattleEngine.prototype.getWaveTrackState = function () {
    var totalWaves = this.mode === 'endless' ? 5 : Math.max(1, (this.levelCfg && this.levelCfg.waves) ? this.levelCfg.waves.length : 1);
    var curWave = this.mode === 'endless' ? (this.waveIndex % 5) : Math.min(totalWaves - 1, this.waveIndex);
    var waveFrac = Math.max(0, Math.min(1, (this.waveDefeatedEnemies || 0) / Math.max(1, this.waveTotalEnemies || 1)));
    var overallProgress = this.allWavesSpawned && this.enemies.length === 0
      ? 1
      : clamp((curWave + waveFrac) / totalWaves, 0, 1);

    var maxPathRatio = 0;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.carryingSnackIdx >= 0) { maxPathRatio = 1; break; }
      var r = e.pathRatio !== undefined ? e.pathRatio : clamp((e.pathProgress || 0) / Math.max(1, e.totalLaneDist || 836), 0, 1);
      if (r > maxPathRatio) maxPathRatio = r;
    }

    return {
      waveIndex: this.waveIndex,
      totalWaves: totalWaves,
      waveDefeated: this.waveDefeatedEnemies || 0,
      waveTotal: this.waveTotalEnemies || 1,
      overallProgress: overallProgress,
      maxPathRatio: maxPathRatio,
      isDanger: maxPathRatio >= 0.72,
      hasBoss: Boolean((this.levelCfg && this.levelCfg.hasBoss) || this.mode === 'endless')
    };
  };

  BattleEngine.prototype.getIntactSnackCount = function () {
    var cnt = 0;
    for (var i = 0; i < this.snacks.length; i++) {
      if (this.snacks[i].state !== 'lost') cnt++;
    }
    return cnt;
  };

  BattleEngine.prototype.getBossEnemy = function () {
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].isBoss) return this.enemies[i];
    }
    return null;
  };

  BattleEngine.prototype.getBattleDpsBreakdown = function (limit) {
    var lim = Math.max(1, limit || 4);
    var list = [];
    var dmgMap = this.damageByFood || {};
    var killMap = this.killsByFood || {};
    var lvMap = this.highestLvByFood || {};
    var foods = Config.FOODS || {};
    Object.keys(dmgMap).forEach(function (fid) {
      var dmg = Math.round(dmgMap[fid] || 0);
      if (dmg <= 0) return;
      var cfg = foods[fid] || { name: fid, shortName: fid };
      list.push({
        foodId: fid,
        name: cfg.name,
        shortName: cfg.shortName,
        dmg: dmg,
        kills: killMap[fid] || 0,
        highestLv: lvMap[fid] || 1
      });
    });
    list.sort(function (a, b) { return b.dmg - a.dmg; });
    var topDmg = list.length > 0 ? Math.max(1, list[0].dmg) : 1;
    for (var i = 0; i < list.length; i++) list[i].ratio = list[i].dmg / topDmg;
    return list.slice(0, lim);
  };

  BattleEngine.prototype.getMvpFood = function () {
    var dpsTop = this.getBattleDpsBreakdown(1);
    if (dpsTop.length > 0) {
      return { id: dpsTop[0].foodId, level: dpsTop[0].highestLv || 1, dmg: dpsTop[0].dmg };
    }
    var bestId = 'food_01';
    var bestLv = 1;
    var units = this.getBoardUnits();
    for (var i = 0; i < units.length; i++) {
      if (units[i].unit.level >= bestLv) {
        bestLv = units[i].unit.level;
        bestId = units[i].unit.id;
      }
    }
    return { id: bestId, level: bestLv, dmg: 0 };
  };

  BattleEngine.prototype.getSummary = function () {
    var intact = this.getIntactSnackCount();
    var stars = 0;
    if (this.phase === 'WIN') {
      stars = 1;
      if (intact >= 3) stars = 2;
      if (intact === 5 && this.reviveCount === 0) stars = 3;
    }
    var rewardCoins = this.phase === 'WIN'
      ? (this.mode === 'daily' ? (this.levelCfg.rewardCoins || 220) : (80 + this.levelId * 20 + stars * 20))
      : Math.max(20, Math.round(this.totalGoldEarned * 0.25));
    var rewardIngredients = this.phase === 'WIN'
      ? (this.mode === 'daily' ? (this.levelCfg.rewardIngredients || 15) : (3 + stars * 2))
      : 1;
    var mvp = this.getMvpFood();
    var badges = [];
    if (this.phase === 'WIN') {
      if (intact === 5 && this.reviveCount === 0) badges.push('🛡️ 无伤守夜');
      if (this.elapsed <= 75) badges.push('⚡ 速通达人');
      if (this.maxLevelReached >= 4) badges.push('🌟 高星厨师');
      if (this.allPropsCleared) badges.push('🏆 道具全清');
    }
    var winMsg = this.levelCfg.winText;
    if (this.phase === 'WIN') {
      if (intact === 5 && this.reviveCount === 0) {
        winMsg = this.levelCfg.winText;
      } else if (intact >= 3) {
        winMsg = '守住 ' + intact + '/5 份夜宵！合出高星就能拿满三星！';
      } else {
        winMsg = '险胜守住 ' + intact + '/5 份夜宵！升级阵容冲刺三星！';
      }
    }
    return {
      mode: this.mode,
      levelId: this.levelId,
      win: this.phase === 'WIN',
      stars: stars,
      badges: badges,
      allPropsCleared: Boolean(this.allPropsCleared),
      brokenPropsCount: this.brokenPropsCount || 0,
      chefAidBonusGold: this.chefAidBonusGold || 0,
      waveReached: this.waveIndex + 1,
      intactSnacks: intact,
      elapsed: Math.round(this.elapsed),
      kills: this.kills,
      bossKills: this.bossKills,
      mergeCount: this.mergeCount,
      wokHeiCount: this.wokHeiCount,
      maxLevelReached: this.maxLevelReached,
      maxCombo: this.maxCombo,
      mvpFoodId: mvp.id,
      mvpFoodLevel: mvp.level,
      damageByFood: Object.assign({}, this.damageByFood),
      killsByFood: Object.assign({}, this.killsByFood),
      highestLvByFood: Object.assign({}, this.highestLvByFood),
      dpsBreakdown: this.getBattleDpsBreakdown(4),
      rewardCoins: rewardCoins,
      rewardIngredients: rewardIngredients,
      rewardShards: this.mode === 'daily' && this.phase === 'WIN' ? (this.levelCfg.rewardShards || 4) : 0,
      pickedCards: this.pickedCards.slice(),
      message: this.phase === 'WIN' ? winMsg : this.levelCfg.failAdvice
    };
  };

  return {
    BattleEngine: BattleEngine,
    getCellCenter: getCellCenter,
    getCellRect: getCellRect
  };
});
