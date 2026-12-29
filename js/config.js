(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Config = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var CANVAS = {
    WIDTH: 750,
    HEIGHT: 1334
  };

  var GRID = {
    COLS: 6,
    ROWS: 7,
    START_X: 39,
    START_Y: 178,
    CELL_W: 112,
    CELL_H: 112,
    GAP_X: 0,
    GAP_Y: 0,
    COL_CENTERS: [95, 207, 319, 431, 543, 655]
  };

  var LAYOUT = {
    TOP_HUD_H: 146,
    BOSS_BAR_Y: 148,
    ENEMY_SPAWN_Y: 184,
    ESCAPE_Y: 182,
    BATTLE_TOP_Y: 178,
    SNACK_LINE_Y: 1020,
    BTN_Y: 1138,
    BTN_H: 148
  };

  var MonetizationConfig = {
    ENABLE_ADS: true,
    ENABLE_IAP: false,
    ENABLE_EXTERNAL_ASSETS: true,
    PLATFORM: 'AUTO',
    AD_UNIT_IDS: {
      wechat: {
        AD_01: 'adunit-wx-revive-placeholder',
        AD_02: 'adunit-wx-double-placeholder',
        AD_03: 'adunit-wx-refresh-placeholder',
        AD_04: 'adunit-wx-takeall-placeholder',
        AD_05: 'adunit-wx-durian-placeholder',
        AD_06: 'adunit-wx-offline-placeholder',
        AD_07: 'adunit-wx-supply-placeholder',
        AD_08: 'adunit-wx-daily-placeholder',
        AD_09: 'adunit-wx-lv5boost-placeholder'
      },
      douyin: {
        AD_01: 'adunit-tt-revive-placeholder',
        AD_02: 'adunit-tt-double-placeholder',
        AD_03: 'adunit-tt-refresh-placeholder',
        AD_04: 'adunit-tt-takeall-placeholder',
        AD_05: 'adunit-tt-durian-placeholder',
        AD_06: 'adunit-tt-offline-placeholder',
        AD_07: 'adunit-tt-supply-placeholder',
        AD_08: 'adunit-tt-daily-placeholder',
        AD_09: 'adunit-tt-lv5boost-placeholder'
      }
    },
    AD_LIMITS: {
      AD_01: 1,
      AD_02: 1,
      AD_03: 2,
      AD_04: 1,
      AD_05: 1,
      AD_06: 1,
      AD_07: 3,
      AD_08: 1,
      AD_09: 1
    },
    AD_DAILY_GLOBAL_LIMIT: 15,
    AD_META: {
      AD_01: { title: '请大厨紧急救场', desc: '恢复3份夜宵 + 全屏锅铲清怪 + 10秒攻速翻倍' },
      AD_02: { title: '夜宵战利品翻倍', desc: '本局金币与食材翻倍（30%概率暴击3倍！）' },
      AD_03: { title: '流派菜单刷新', desc: '重新抽取 3 张强化卡' },
      AD_04: { title: '传说时刻·全员都要', desc: '本轮 3 张强化卡全部带走' },
      AD_05: { title: '限定助战·榴莲大炮', desc: '本局立刻派出 3 级榴莲大炮助战' },
      AD_06: { title: '离线厨房收益翻倍', desc: '离线产出金币 × 2' },
      AD_07: { title: '免费补给箱', desc: '领取 1 张召唤券 + 2 皮肤碎片 + 80 金币' },
      AD_08: { title: '每日菜单重试', desc: '获得今日菜单额外挑战机会 1 次' },
      AD_09: { title: '缺1合5星免费补位', desc: '立即空降同款4级美食凑齐满星' }
    },
    RESERVED_IAP_SKUS: [
      { id: 'privilege_adfree', tier: 'monthly', enabled: false },
      { id: 'starter_pack', tier: 'entry', enabled: false },
      { id: 'skin_bundle', tier: 'cosmetic', enabled: false },
      { id: 'growth_fund', tier: 'milestone', enabled: false }
    ]
  };

  var AssetManifest = {
    bg: {
      ch1_fridge: 'assets/bg/ch1_fridge.jpg',
      ch2_stove: 'assets/bg/ch2_stove.jpg',
      ch3_table: 'assets/bg/ch3_table.jpg',
      ch4_locker: 'assets/bg/ch4_locker.jpg',
      ch5_izakaya: 'assets/bg/ch5_izakaya.jpg',
      home_kitchen: 'assets/bg/home_kitchen.jpg'
    },
    foods: {
      food_01: 'assets/foods/food_01.png',
      food_02: 'assets/foods/food_02.png',
      food_03: 'assets/foods/food_03.png',
      food_04: 'assets/foods/food_04.png',
      food_05: 'assets/foods/food_05.png',
      food_06: 'assets/foods/food_06.png',
      food_07: 'assets/foods/food_07.png',
      food_08: 'assets/foods/food_08.png',
      food_09: 'assets/foods/food_09.png',
      food_10: 'assets/foods/food_10.png',
      food_11: 'assets/foods/food_11.png',
      food_12: 'assets/foods/food_12.png',
      minion_bun: 'assets/foods/minion_bun.png'
    },
    foodEvolutions: {
      food_01_lv3: 'assets/foods/food_01_lv3.png',
      food_01_lv5: 'assets/foods/food_01_lv5.png',
      food_02_lv3: 'assets/foods/food_02_lv3.png',
      food_02_lv5: 'assets/foods/food_02_lv5.png',
      food_03_lv3: 'assets/foods/food_03_lv3.png',
      food_03_lv5: 'assets/foods/food_03_lv5.png',
      food_04_lv3: 'assets/foods/food_04_lv3.png',
      food_04_lv5: 'assets/foods/food_04_lv5.png',
      food_05_lv3: 'assets/foods/food_05_lv3.png',
      food_05_lv5: 'assets/foods/food_05_lv5.png',
      food_06_lv3: 'assets/foods/food_06_lv3.png',
      food_06_lv5: 'assets/foods/food_06_lv5.png',
      food_07_lv3: 'assets/foods/food_07_lv3.png',
      food_07_lv5: 'assets/foods/food_07_lv5.png',
      food_08_lv3: 'assets/foods/food_08_lv3.png',
      food_08_lv5: 'assets/foods/food_08_lv5.png',
      food_09_lv3: 'assets/foods/food_09_lv3.png',
      food_09_lv5: 'assets/foods/food_09_lv5.png',
      food_10_lv3: 'assets/foods/food_10_lv3.png',
      food_10_lv5: 'assets/foods/food_10_lv5.png',
      food_11_lv3: 'assets/foods/food_11_lv3.png',
      food_11_lv5: 'assets/foods/food_11_lv5.png',
      food_12_lv3: 'assets/foods/food_12_lv3.png',
      food_12_lv5: 'assets/foods/food_12_lv5.png'
    },
    enemies: {
      rat: 'assets/enemies/rat.png',
      ant: 'assets/enemies/ant.png',
      elite_rat: 'assets/enemies/elite_rat.png',
      cockroach: 'assets/enemies/cockroach.png',
      fly: 'assets/enemies/fly.png',
      cat: 'assets/enemies/cat.png',
      snail: 'assets/enemies/snail.png',
      spider: 'assets/enemies/spider.png',
      mosquito: 'assets/enemies/mosquito.png',
      beetle: 'assets/enemies/beetle.png',
      bat: 'assets/enemies/bat.png',
      hedgehog: 'assets/enemies/hedgehog.png',
      crow: 'assets/enemies/crow.png',
      boss_rat: 'assets/enemies/boss_rat.png',
      boss_cockroach: 'assets/enemies/boss_cockroach.png',
      boss_cat: 'assets/enemies/boss_cat.png',
      boss_fly: 'assets/enemies/boss_fly.png',
      boss_raccoon: 'assets/enemies/boss_raccoon.png'
    },
    ui: {
      bowl_base: 'assets/ui/bowl_base.png',
      chef_girl: 'assets/ui/chef_girl.png',
      chef_girl_happy: 'assets/ui/chef_girl_happy.png',
      chef_girl_shock: 'assets/ui/chef_girl_shock.png',
      chef_spatula: 'assets/ui/chef_spatula.png',
      greedy_cat: 'assets/ui/greedy_cat.png',
      icon_wokhei: 'assets/ui/icon_wokhei.png',
      logo_title: 'assets/ui/logo_title.png',
      star_chest: 'assets/ui/star_chest.png',
      supply_box: 'assets/ui/supply_box.png',
      wood_shelf: 'assets/ui/wood_shelf.jpg'
    },
    props: {
      prop_milk: 'assets/props/prop_milk.png',
      prop_egg: 'assets/props/prop_egg.png',
      prop_pot: 'assets/props/prop_pot.png',
      prop_bowl: 'assets/props/prop_bowl.png',
      prop_locker: 'assets/props/prop_locker.png',
      prop_barrel: 'assets/props/prop_barrel.png',
      slot_ice_lock: 'assets/props/slot_ice_lock.png',
      slot_buff_atk: 'assets/props/slot_buff_atk.png',
      slot_buff_aspd: 'assets/props/slot_buff_aspd.png'
    },
    snacks: {
      snack_burger: 'assets/snacks/snack_burger.png',
      snack_onigiri: 'assets/snacks/snack_onigiri.png',
      snack_fries: 'assets/snacks/snack_fries.png',
      snack_milktea: 'assets/snacks/snack_milktea.png',
      snack_baozi: 'assets/snacks/snack_baozi.png'
    },
    vfx: {
      proj_punch_wave: 'assets/vfx/proj_punch_wave.png',
      proj_fry_arrow: 'assets/vfx/proj_fry_arrow.png',
      proj_boba_pearl: 'assets/vfx/proj_boba_pearl.png',
      proj_pizza_disc: 'assets/vfx/proj_pizza_disc.png',
      proj_sushi_slash: 'assets/vfx/proj_sushi_slash.png',
      proj_durian_bomb: 'assets/vfx/proj_durian_bomb.png'
    }
  };

  var AvailableExternalAssets = {
    "bg:ch1_fridge": "assets/bg/ch1_fridge.jpg",
    "bg:ch2_stove": "assets/bg/ch2_stove.jpg",
    "bg:ch3_table": "assets/bg/ch3_table.jpg",
    "bg:ch4_locker": "assets/bg/ch4_locker.jpg",
    "bg:ch5_izakaya": "assets/bg/ch5_izakaya.jpg",
    "bg:home_kitchen": "assets/bg/home_kitchen.jpg",
    "foods:food_01": "assets/foods/food_01.png",
    "foodEvolutions:food_01_lv3": "assets/foods/food_01_lv3.png",
    "foodEvolutions:food_01_lv5": "assets/foods/food_01_lv5.png",
    "foods:food_02": "assets/foods/food_02.png",
    "foodEvolutions:food_02_lv3": "assets/foods/food_02_lv3.png",
    "foodEvolutions:food_02_lv5": "assets/foods/food_02_lv5.png",
    "foods:food_03": "assets/foods/food_03.png",
    "foodEvolutions:food_03_lv3": "assets/foods/food_03_lv3.png",
    "foodEvolutions:food_03_lv5": "assets/foods/food_03_lv5.png",
    "foods:food_04": "assets/foods/food_04.png",
    "foodEvolutions:food_04_lv3": "assets/foods/food_04_lv3.png",
    "foodEvolutions:food_04_lv5": "assets/foods/food_04_lv5.png",
    "foods:food_05": "assets/foods/food_05.png",
    "foodEvolutions:food_05_lv3": "assets/foods/food_05_lv3.png",
    "foodEvolutions:food_05_lv5": "assets/foods/food_05_lv5.png",
    "foods:food_06": "assets/foods/food_06.png",
    "foodEvolutions:food_06_lv3": "assets/foods/food_06_lv3.png",
    "foodEvolutions:food_06_lv5": "assets/foods/food_06_lv5.png",
    "foods:food_07": "assets/foods/food_07.png",
    "foodEvolutions:food_07_lv3": "assets/foods/food_07_lv3.png",
    "foodEvolutions:food_07_lv5": "assets/foods/food_07_lv5.png",
    "foods:food_08": "assets/foods/food_08.png",
    "foodEvolutions:food_08_lv3": "assets/foods/food_08_lv3.png",
    "foodEvolutions:food_08_lv5": "assets/foods/food_08_lv5.png",
    "foods:food_09": "assets/foods/food_09.png",
    "foodEvolutions:food_09_lv3": "assets/foods/food_09_lv3.png",
    "foodEvolutions:food_09_lv5": "assets/foods/food_09_lv5.png",
    "foods:food_10": "assets/foods/food_10.png",
    "foodEvolutions:food_10_lv3": "assets/foods/food_10_lv3.png",
    "foodEvolutions:food_10_lv5": "assets/foods/food_10_lv5.png",
    "foods:food_11": "assets/foods/food_11.png",
    "foodEvolutions:food_11_lv3": "assets/foods/food_11_lv3.png",
    "foodEvolutions:food_11_lv5": "assets/foods/food_11_lv5.png",
    "foods:food_12": "assets/foods/food_12.png",
    "foodEvolutions:food_12_lv3": "assets/foods/food_12_lv3.png",
    "foodEvolutions:food_12_lv5": "assets/foods/food_12_lv5.png",
    "foods:minion_bun": "assets/foods/minion_bun.png",
    "enemies:ant": "assets/enemies/ant.png",
    "enemies:bat": "assets/enemies/bat.png",
    "enemies:beetle": "assets/enemies/beetle.png",
    "enemies:boss_cat": "assets/enemies/boss_cat.png",
    "enemies:boss_cockroach": "assets/enemies/boss_cockroach.png",
    "enemies:boss_fly": "assets/enemies/boss_fly.png",
    "enemies:boss_raccoon": "assets/enemies/boss_raccoon.png",
    "enemies:boss_rat": "assets/enemies/boss_rat.png",
    "enemies:cat": "assets/enemies/cat.png",
    "enemies:cockroach": "assets/enemies/cockroach.png",
    "enemies:crow": "assets/enemies/crow.png",
    "enemies:elite_rat": "assets/enemies/elite_rat.png",
    "enemies:fly": "assets/enemies/fly.png",
    "enemies:hedgehog": "assets/enemies/hedgehog.png",
    "enemies:mosquito": "assets/enemies/mosquito.png",
    "enemies:rat": "assets/enemies/rat.png",
    "enemies:snail": "assets/enemies/snail.png",
    "enemies:spider": "assets/enemies/spider.png",
    "ui:bowl_base": "assets/ui/bowl_base.png",
    "ui:chef_girl": "assets/ui/chef_girl.png",
    "ui:chef_girl_happy": "assets/ui/chef_girl_happy.png",
    "ui:chef_girl_shock": "assets/ui/chef_girl_shock.png",
    "ui:chef_spatula": "assets/ui/chef_spatula.png",
    "ui:greedy_cat": "assets/ui/greedy_cat.png",
    "ui:icon_wokhei": "assets/ui/icon_wokhei.png",
    "ui:logo_title": "assets/ui/logo_title.png",
    "ui:star_chest": "assets/ui/star_chest.png",
    "ui:supply_box": "assets/ui/supply_box.png",
    "ui:wood_shelf": "assets/ui/wood_shelf.jpg",
    "props:prop_barrel": "assets/props/prop_barrel.png",
    "props:prop_bowl": "assets/props/prop_bowl.png",
    "props:prop_egg": "assets/props/prop_egg.png",
    "props:prop_locker": "assets/props/prop_locker.png",
    "props:prop_milk": "assets/props/prop_milk.png",
    "props:prop_pot": "assets/props/prop_pot.png",
    "props:slot_buff_aspd": "assets/props/slot_buff_aspd.png",
    "props:slot_buff_atk": "assets/props/slot_buff_atk.png",
    "props:slot_ice_lock": "assets/props/slot_ice_lock.png",
    "snacks:snack_baozi": "assets/snacks/snack_baozi.png",
    "snacks:snack_burger": "assets/snacks/snack_burger.png",
    "snacks:snack_fries": "assets/snacks/snack_fries.png",
    "snacks:snack_milktea": "assets/snacks/snack_milktea.png",
    "snacks:snack_onigiri": "assets/snacks/snack_onigiri.png",
    "vfx:proj_boba_pearl": "assets/vfx/proj_boba_pearl.png",
    "vfx:proj_durian_bomb": "assets/vfx/proj_durian_bomb.png",
    "vfx:proj_fry_arrow": "assets/vfx/proj_fry_arrow.png",
    "vfx:proj_pizza_disc": "assets/vfx/proj_pizza_disc.png",
    "vfx:proj_punch_wave": "assets/vfx/proj_punch_wave.png",
    "vfx:proj_sushi_slash": "assets/vfx/proj_sushi_slash.png"
  };

  function gridPt(r, c) {
    return {
      r: r,
      c: c,
      x: GRID.START_X + c * GRID.CELL_W + GRID.CELL_W * 0.5,
      y: GRID.START_Y + r * GRID.CELL_H + GRID.CELL_H * 0.5
    };
  }

  function buildLane(coords) {
    var pts = [];
    for (var i = 0; i < coords.length; i++) {
      pts.push(gridPt(coords[i][0], coords[i][1]));
    }
    var last = pts[pts.length - 1];
    pts.push({ r: last.r, c: last.c, x: last.x, y: LAYOUT.SNACK_LINE_Y });
    return pts;
  }

  function collectPathCells(lanesCoords) {
    var seen = {};
    var cells = [];
    for (var l = 0; l < lanesCoords.length; l++) {
      var list = lanesCoords[l];
      for (var i = 0; i < list.length; i++) {
        var r = list[i][0], c = list[i][1];
        var k = r + '_' + c;
        if (!seen[k]) {
          seen[k] = true;
          cells.push([r, c]);
        }
      }
    }
    return cells;
  }

  var CH1_LANES = [
    [[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[2,3],[2,2],[2,1],[3,1],[4,1],[4,2],[4,3],[4,4],[5,4],[6,4]]
  ];
  var CH2_LANES = [
    [[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[4,2],[5,2],[6,2]],
    [[0,5],[1,5],[2,5],[3,5],[3,4],[3,3],[4,3],[5,3],[6,3]]
  ];
  var CH3_LANES = [
    [[0,1],[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[5,1],[5,2],[5,3],[6,3]]
  ];
  var CH4_LANES = [
    [[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[2,3],[2,2],[2,1],[3,1],[4,1],[4,2],[4,3],[4,4],[5,4],[6,4]]
  ];
  var CH5_LANES = [
    [[0,0],[0,1],[0,2],[1,2],[2,2],[3,2],[3,3],[3,4],[4,4],[5,4],[6,4]],
    [[0,5],[0,4],[0,3],[1,3],[2,3],[3,3],[3,2],[3,1],[4,1],[5,1],[6,1]]
  ];

  var CHAPTER_TERRAIN = {
    1: {
      name: 'S型冰箱蛇形弯道',
      pathStyle: 'fridge',
      pathSpeedScale: 1.65,
      pathCells: collectPathCells(CH1_LANES),
      lanes: [buildLane(CH1_LANES[0])],
      slots: [
        { row: 1, col: 1 },
        { row: 1, col: 2, buffType: 'aspd' },
        { row: 1, col: 3 },
        { row: 3, col: 2 },
        { row: 3, col: 3, buffType: 'atk' },
        { row: 3, col: 4 },
        { row: 5, col: 3 },
        { row: 5, col: 2 },
        { row: 0, col: 5 },
        { row: 1, col: 5 },
        { row: 2, col: 0 },
        { row: 3, col: 0 }
      ],
      obstacles: [
        { type: 'milk', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 92, h: 84 },
        { type: 'egg_tray', x: gridPt(5, 1).x, y: gridPt(5, 1).y, w: 104, h: 80 }
      ]
    },
    2: {
      name: '灶台Y型双路汇合',
      pathStyle: 'stove',
      pathSpeedScale: 1.25,
      pathCells: collectPathCells(CH2_LANES),
      lanes: [buildLane(CH2_LANES[0]), buildLane(CH2_LANES[1])],
      slots: [
        { row: 2, col: 1 },
        { row: 2, col: 2, buffType: 'atk' },
        { row: 2, col: 3, buffType: 'aspd' },
        { row: 2, col: 4 },
        { row: 1, col: 1 },
        { row: 1, col: 4 },
        { row: 4, col: 1 },
        { row: 4, col: 4 },
        { row: 5, col: 1 },
        { row: 5, col: 4 },
        { row: 1, col: 2 },
        { row: 1, col: 3 }
      ],
      obstacles: [
        { type: 'pot', x: (gridPt(0, 2).x + gridPt(0, 3).x) * 0.5, y: gridPt(0, 2).y, w: 148, h: 102 },
        { type: 'bowl', x: gridPt(5, 0).x, y: gridPt(5, 0).y, w: 96, h: 76 },
        { type: 'bowl', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 96, h: 76 }
      ]
    },
    3: {
      name: '餐桌回字环岛',
      pathStyle: 'table',
      pathSpeedScale: 1.40,
      pathCells: collectPathCells(CH3_LANES),
      lanes: [buildLane(CH3_LANES[0])],
      slots: [
        { row: 2, col: 2, buffType: 'atk' },
        { row: 2, col: 3, buffType: 'aspd' },
        { row: 3, col: 3 },
        { row: 3, col: 2 },
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 2, col: 0 },
        { row: 3, col: 0 },
        { row: 2, col: 5 },
        { row: 3, col: 5 },
        { row: 5, col: 4 },
        { row: 6, col: 2 }
      ],
      obstacles: [
        { type: 'bowl', x: gridPt(0, 0).x, y: gridPt(0, 0).y, w: 96, h: 76 },
        { type: 'bowl', x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 96, h: 76 }
      ]
    },
    4: {
      name: '外卖柜隧道绕行',
      pathStyle: 'locker',
      pathSpeedScale: 1.45,
      pathCells: collectPathCells(CH4_LANES),
      lanes: [buildLane(CH4_LANES[0])],
      tunnel: {
        cells: [[2, 2], [2, 3]],
        minX: gridPt(2, 2).x - 50,
        maxX: gridPt(2, 3).x + 50,
        minY: gridPt(2, 2).y - 45,
        maxY: gridPt(2, 2).y + 45,
        cx: (gridPt(2, 2).x + gridPt(2, 3).x) * 0.5,
        cy: gridPt(2, 2).y
      },
      slots: [
        { row: 1, col: 1 },
        { row: 1, col: 2, buffType: 'atk' },
        { row: 1, col: 3 },
        { row: 3, col: 2, buffType: 'aspd' },
        { row: 3, col: 3 },
        { row: 3, col: 4 },
        { row: 5, col: 2 },
        { row: 5, col: 3 },
        { row: 0, col: 5 },
        { row: 1, col: 5 },
        { row: 3, col: 0 },
        { row: 5, col: 1 }
      ],
      obstacles: [
        { type: 'locker_post', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 98, h: 86 },
        { type: 'locker_post', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 98, h: 86 }
      ]
    },
    5: {
      name: '食堂双岔交叉路',
      pathStyle: 'izakaya',
      pathSpeedScale: 1.0,
      pathCells: collectPathCells(CH5_LANES),
      lanes: [buildLane(CH5_LANES[0]), buildLane(CH5_LANES[1])],
      slots: [
        { row: 1, col: 1 },
        { row: 2, col: 1, buffType: 'atk' },
        { row: 2, col: 0 },
        { row: 1, col: 4, buffType: 'aspd' },
        { row: 2, col: 4 },
        { row: 2, col: 5 },
        { row: 4, col: 2 },
        { row: 4, col: 3 },
        { row: 5, col: 3 },
        { row: 5, col: 2 },
        { row: 4, col: 0 },
        { row: 4, col: 5 }
      ],
      obstacles: [
        { type: 'barrel', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 94, h: 90 },
        { type: 'barrel', x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 94, h: 90 }
      ]
    }
  };

  var STAR_CHESTS = [
    { id: 'star_5', stars: 5, label: '5★礼盒', coins: 200, ingredients: 10, shards: 3 },
    { id: 'star_15', stars: 15, label: '15★礼盒', coins: 500, ingredients: 25, shards: 6 },
    { id: 'star_30', stars: 30, label: '30★礼盒', coins: 1000, ingredients: 50, shards: 12 }
  ];

  var CHAPTERS = [
    { id: 1, name: '第1章 冰箱保卫战', shortName: '冰箱', bgKey: 'ch1_fridge', openSlots: 8, hpScale: 1.0, bossId: 'boss_rat', themeColor: '#38BDF8' },
    { id: 2, name: '第2章 灶台攻防战', shortName: '灶台', bgKey: 'ch2_stove', openSlots: 10, hpScale: 1.6, bossId: 'boss_cockroach', themeColor: '#F97316' },
    { id: 3, name: '第3章 餐桌守卫战', shortName: '餐桌', bgKey: 'ch3_table', openSlots: 12, hpScale: 2.4, bossId: 'boss_cat', themeColor: '#F59E0B' },
    { id: 4, name: '第4章 外卖柜夜战', shortName: '外卖柜', bgKey: 'ch4_locker', openSlots: 12, hpScale: 3.5, bossId: 'boss_fly', themeColor: '#6366F1' },
    { id: 5, name: '第5章 深夜食堂', shortName: '食堂', bgKey: 'ch5_izakaya', openSlots: 12, hpScale: 5.0, bossId: 'boss_raccoon', themeColor: '#EF4444' }
  ];

  var FOODS = {
    food_01: {
      id: 'food_01', name: '汉堡队长', shortName: '汉堡', role: '均衡射手', projType: 'burger',
      personality: '认真负责，夜宵军团灵魂队长', counterTip: '均衡输出并鼓舞全队攻速',
      baseAtk: 12, baseAspd: 1.2, hp: 120, range: 255, muzzleDist: 28, color: '#F59E0B', accent: '#EF4444', skillCd: 20,
      skillDesc: '每20秒全队攻速+15%（5秒）', unlockChapter: 1,
      forms: ['小汉堡', '双层汉堡', '巨无霸汉堡', '金边汉堡王', '夜宵守护者'],
      lines: ['夜宵在，我在！', '老鼠退散！', '合成完成，火力全开！']
    },
    food_02: {
      id: 'food_02', name: '薯条射手', shortName: '薯条', role: '高频对空', projType: 'fries',
      personality: '话多手快，专治各种乱飞', counterTip: '优先点杀苍蝇/蚊子/蝙蝠/乌鸦',
      baseAtk: 6, baseAspd: 2.5, hp: 100, range: 390, muzzleDist: 28, color: '#FACC15', accent: '#DC2626', skillCd: 14,
      skillDesc: '优先对空；连射期间攻速翻倍', unlockChapter: 1,
      forms: ['小薯条', '中薯条', '大薯条', '薯条大炮', '金黄薯条塔'],
      lines: ['看我的连射！', '一根都不许偷！', '别跑别跑！']
    },
    food_03: {
      id: 'food_03', name: '奶茶法师', shortName: '奶茶', role: '减速控制', projType: 'boba',
      personality: '温柔甜美，珍珠泼洒毫不留情', counterTip: '减速控制+范围破甲',
      baseAtk: 8, baseAspd: 1.0, hp: 110, range: 325, muzzleDist: 30, color: '#D97706', accent: '#FDE68A', skillCd: 12,
      skillDesc: '普攻减速30%（2秒）；范围泼洒破甲', unlockChapter: 1,
      forms: ['小杯奶茶', '中杯奶茶', '大杯奶茶', '珍珠奶茶塔', '夜宵奶茶仙子'],
      lines: ['慢一点哦~', '珍珠来啦！', '不许偷喝！']
    },
    food_04: {
      id: 'food_04', name: '包子肉盾', shortName: '包子', role: '前排坦克', projType: 'steam',
      personality: '憨厚可靠，蒸汽围巾挡千军', counterTip: '前排阻挡地面敌人并蒸汽击退',
      baseAtk: 5, baseAspd: 0.6, hp: 300, range: 240, muzzleDist: 24, color: '#FFFBEB', accent: '#F59E0B', skillCd: 11,
      skillDesc: '阻挡同列地面敌人，蒸汽击退回血', unlockChapter: 1,
      forms: ['小包子', '大包子', '灌汤包', '包子将军', '夜宵包子山'],
      lines: ['我挡着！', '别过来！', '夜宵我护着！']
    },
    food_05: {
      id: 'food_05', name: '辣椒酱', shortName: '辣椒', role: '持续灼烧', projType: 'flame',
      personality: '脾气火爆，瓶盖是战盔', counterTip: '克制厚盾蟑螂/甲虫/蜗牛',
      baseAtk: 10, baseAspd: 1.0, hp: 110, range: 275, muzzleDist: 28, color: '#EF4444', accent: '#FCA5A5', skillCd: 13,
      skillDesc: '灼烧5点/秒（叠3层）；扇形喷火清列', unlockChapter: 2,
      forms: ['小辣椒酱', '辣酱瓶', '火焰辣酱', '熔岩辣酱', '夜宵火神'],
      lines: ['辣不辣！', '烧退你们！', '我的夜宵我做主！']
    },
    food_06: {
      id: 'food_06', name: '冰淇淋', shortName: '冰激凌', role: '群体冰冻', projType: 'ice',
      personality: '怕热又怕吵，甜筒就是法杖', counterTip: '冰冻打断流浪猫扑击与刺猬冲锋',
      baseAtk: 9, baseAspd: 0.8, hp: 110, range: 315, muzzleDist: 26, color: '#38BDF8', accent: '#F472B6', skillCd: 15,
      skillDesc: '15%概率冰冻1秒；全屏冰冻风暴', unlockChapter: 2,
      forms: ['小冰淇淋', '双球冰淇淋', '三球冰淇淋', '冰淇淋城堡', '夜宵冰雪女王'],
      lines: ['好冷好冷~', '冻住啦！', '别碰我的甜筒！']
    },
    food_07: {
      id: 'food_07', name: '披萨飞盘', shortName: '披萨', role: '范围溅射', projType: 'pizza',
      personality: '爱炫技转圈，切片当飞盘', counterTip: '溅射清理蚂蚁/苍蝇/甲虫群',
      baseAtk: 16, baseAspd: 0.7, hp: 120, range: 345, muzzleDist: 28, color: '#FB923C', accent: '#FDE047', skillCd: 14,
      skillDesc: '溅射周围1格；飞盘弹跳5次', unlockChapter: 2,
      forms: ['小披萨', '整张披萨', '豪华披萨', '飞盘披萨', '夜宵披萨侠'],
      lines: ['看我转圈！', '一块都不许拿！', '飞盘来啦！']
    },
    food_08: {
      id: 'food_08', name: '寿司忍者', shortName: '寿司', role: '暴击刺客', projType: 'sushi',
      personality: '沉默寡言，刀工快准狠', counterTip: '20%高暴击专秒首领与乌鸦',
      baseAtk: 18, baseAspd: 0.9, hp: 110, range: 300, muzzleDist: 26, color: '#F43F5E', accent: '#ECFDF5', skillCd: 16,
      skillDesc: '20%暴击/200%暴伤；召唤影分身', unlockChapter: 2,
      forms: ['小寿司', '双拼寿司', '豪华寿司船', '忍者寿司', '夜宵忍者大师'],
      lines: ['……', '目标锁定！', '一击退敌！']
    },
    food_09: {
      id: 'food_09', name: '饺子兄弟', shortName: '饺子', role: '双发射手', projType: 'dumpling',
      personality: '兄弟齐心，一上场就是俩', counterTip: '3级后三发齐射火力翻倍',
      baseAtk: 14, baseAspd: 1.1, hp: 115, range: 340, muzzleDist: 24, color: '#FEF3C7', accent: '#F59E0B', skillCd: 14,
      skillDesc: '双发子弹，3级以上变三发齐射', unlockChapter: 3,
      forms: ['饺子双人组', '饺子三人组', '饺子小队', '饺子军团', '夜宵饺子王'],
      lines: ['我们一起上！', '一个都不能少！', '守住夜宵！']
    },
    food_10: {
      id: 'food_10', name: '拉面师傅', shortName: '拉面', role: '穿透射手', projType: 'noodle',
      personality: '沉稳大师，面条化作长鞭', counterTip: '同列穿透3名敌人，克制后排蜘蛛',
      baseAtk: 14, baseAspd: 0.8, hp: 120, range: 410, muzzleDist: 28, color: '#FBBF24', accent: '#B91C1C', skillCd: 15,
      skillDesc: '穿透同列3名敌人；横扫一排', unlockChapter: 3,
      forms: ['小碗拉面', '大碗拉面', '豪华拉面', '拉面大师', '夜宵面神'],
      lines: ['面条来啦！', '一列都退下！', '汤都不许偷喝！']
    },
    food_11: {
      id: 'food_11', name: '蛋糕公主', shortName: '蛋糕', role: '辅助增益', projType: 'cake',
      personality: '优雅奶油裙，团队最强应援', counterTip: '为上下左右邻格加攻速+15%与攻击+15%',
      baseAtk: 6, baseAspd: 0.8, hp: 120, range: 285, muzzleDist: 24, color: '#F472B6', accent: '#FFF1F2', skillCd: 16,
      skillDesc: '邻格美食攻击/攻速+15%；全队回血', unlockChapter: 3,
      forms: ['小蛋糕', '双层蛋糕', '三层蛋糕', '蛋糕城堡', '夜宵蛋糕女王'],
      lines: ['优雅地守夜宵~', '蜡烛点起来！', '不许偷吃蛋糕！']
    },
    food_12: {
      id: 'food_12', name: '榴莲大炮', shortName: '榴莲', role: '限定重炮', projType: 'durian',
      personality: '外表扎人内心软，威力霸道', counterTip: '2格超大溅射+全屏高伤眩晕',
      baseAtk: 40, baseAspd: 0.4, hp: 200, range: 430, muzzleDist: 34, color: '#84CC16', accent: '#FACC15', skillCd: 14,
      skillDesc: '2格超大溅射；全屏高伤眩晕', unlockChapter: 99,
      forms: ['小榴莲', '大榴莲', '榴莲炮塔', '黄金榴莲', '夜宵榴莲王'],
      lines: ['闻到没有！', '扎手吧！', '夜宵禁区！']
    }
  };

  var STARTER_POOL = ['food_01', 'food_02', 'food_03', 'food_04'];

  var SYNERGIES = [
    {
      id: 'happy_meal',
      name: '肥宅快乐餐',
      badge: '汉堡+薯条+奶茶',
      requires: ['food_01', 'food_02', 'food_03'],
      desc: '三者攻速+20%，击杀额外+2金币',
      color: '#F59E0B',
      effects: { aspdBonus: 0.2, killGoldBonus: 2 }
    },
    {
      id: 'ice_fire',
      name: '冰火两重天',
      badge: '辣椒+冰淇淋',
      requires: ['food_05', 'food_06'],
      desc: '攻击减速/冰冻敌人造成150%额外真伤',
      color: '#EC4899',
      effects: { meltTrueDmgRatio: 1.5 }
    },
    {
      id: 'carb_bomb',
      name: '碳水炸弹',
      badge: '包子+饺子+拉面',
      requires: ['food_04', 'food_09', 'food_10'],
      desc: '包子每秒回血3%，饺子拉面穿透+1',
      color: '#FB923C',
      effects: { tankRegenPct: 0.03, pierceBonus: 1 }
    },
    {
      id: 'sweet_sushi',
      name: '精致日料甜点',
      badge: '寿司+蛋糕',
      requires: ['food_08', 'food_11'],
      desc: '寿司暴击率+15%，暴击伤害+50%',
      color: '#F43F5E',
      effects: { critChanceBonus: 0.15, critDmgBonus: 0.5 }
    }
  ];

  var SUMMON_ECONOMY = {
    FIRST_COST: 50,
    STEP: 20,
    MAX_COST: 200
  };

  function getSummonCostByCount(summonCount) {
    var k = Math.max(0, summonCount || 0);
    return Math.min(SUMMON_ECONOMY.MAX_COST, SUMMON_ECONOMY.FIRST_COST + SUMMON_ECONOMY.STEP * k);
  }

  var MERGE_ATK_MULTS = [1, 2.2, 5.06, 12.144, 30.36];

  function getLevelNormalHp(levelId) {
    var n = Math.max(1, levelId || 1);
    return Math.round(120 * Math.pow(1.18, n - 1));
  }

  var ENEMIES = {
    rat: { id: 'rat', name: '偷吃老鼠', hp: 120, hpMult: 1.0, shield: 0, speed: 56, gold: 14, radius: 26, flying: false, isElite: false, isBoss: false, color: '#64748B', accent: '#94A3B8', weakness: '薯条快速清理', desc: '抱着小奶酪的偷吃惯犯' },
    ant: { id: 'ant', name: '蚂蚁大军', hp: 72, hpMult: 0.6, shield: 0, speed: 95, gold: 10, radius: 19, flying: false, isElite: false, isBoss: false, color: '#475569', accent: '#A855F7', weakness: '披萨溅射、辣椒灼烧', desc: '排队搬运夜宵糖粒，速度极快' },
    elite_rat: { id: 'elite_rat', name: '护盾奶酪鼠', hp: 420, hpMult: 3.5, shield: 80, speed: 40, gold: 32, radius: 34, flying: false, isElite: true, isBoss: false, color: '#475569', accent: '#38BDF8', weakness: '高星合成火力集火', desc: '头顶奶酪盾牌的坦克老鼠' },
    cockroach: { id: 'cockroach', name: '蟑螂兄弟', hp: 280, hpMult: 2.3, shield: 90, speed: 40, gold: 22, radius: 30, flying: false, isElite: false, isBoss: false, color: '#4C1D95', accent: '#A78BFA', weakness: '辣椒灼烧、寿司暴击', desc: '戴着安全帽的硬壳偷吃客' },
    fly: { id: 'fly', name: '苍蝇侦察兵', hp: 72, hpMult: 0.6, shield: 0, speed: 74, gold: 14, radius: 22, flying: true, isElite: false, isBoss: false, color: '#334155', accent: '#34D399', weakness: '薯条对空点杀', desc: '飞行越过前排包子直扑后方' },
    cat: { id: 'cat', name: '流浪猫', hp: 180, hpMult: 1.5, shield: 0, speed: 76, gold: 24, radius: 29, flying: false, isElite: false, isBoss: false, color: '#6366F1', accent: '#A5B4FC', weakness: '冰淇淋冰冻、奶茶减速', desc: '跳跃扑晕最高级美食 2 秒' },
    snail: { id: 'snail', name: '蜗牛搬运工', hp: 480, hpMult: 4.0, shield: 0, speed: 26, gold: 38, radius: 32, flying: false, isElite: true, isBoss: false, color: '#115E59', accent: '#2DD4BF', weakness: '持续灼烧与暴击', desc: '超高血量但击退掉落大量金币' },
    spider: { id: 'spider', name: '蜘蛛织网者', hp: 144, hpMult: 1.2, shield: 0, speed: 48, gold: 20, radius: 25, flying: false, isElite: false, isBoss: false, color: '#312E81', accent: '#C084FC', weakness: '拉面穿透打后排', desc: '远程吐网降低美食攻速' },
    mosquito: { id: 'mosquito', name: '蚊子吸血鬼', hp: 72, hpMult: 0.6, shield: 0, speed: 82, gold: 16, radius: 21, flying: true, isElite: false, isBoss: false, color: '#581C87', accent: '#E879F9', weakness: '薯条高频集火', desc: '飞行吸取能量回复自身血量' },
    beetle: { id: 'beetle', name: '甲虫坦克', hp: 420, hpMult: 3.5, shield: 80, speed: 34, gold: 32, radius: 32, flying: false, isElite: true, isBoss: false, color: '#064E3B', accent: '#34D399', weakness: '灼烧和溅射伤害', desc: '正面硬甲减伤 40%' },
    bat: { id: 'bat', name: '蝙蝠夜行者', hp: 108, hpMult: 0.9, shield: 0, speed: 70, gold: 20, radius: 24, flying: true, isElite: false, isBoss: false, color: '#3B0764', accent: '#C084FC', weakness: '减速或冰冻后必中', desc: '飞行飘忽，自带 25% 闪避' },
    hedgehog: { id: 'hedgehog', name: '刺猬滚滚', hp: 216, hpMult: 1.8, shield: 0, speed: 58, gold: 24, radius: 28, flying: false, isElite: false, isBoss: false, color: '#3F3F46', accent: '#A1A1AA', weakness: '冰冻打断滚动冲锋', desc: '周期缩成球加速冲锋' },
    crow: { id: 'crow', name: '乌鸦小偷', hp: 96, hpMult: 0.8, shield: 0, speed: 74, gold: 36, radius: 24, flying: true, isElite: false, isBoss: false, color: '#1E293B', accent: '#38BDF8', weakness: '寿司暴击秒杀返双倍币', desc: '出场偷走15币，击退返还36币' },
    boss_rat: { id: 'boss_rat', name: '偷吃大老鼠', hp: 2800, hpMult: 24, shield: 0, speed: 32, gold: 150, radius: 54, flying: false, isElite: true, isBoss: true, color: '#334155', accent: '#A855F7', fleeLine: '夜宵我还会回来的！', weakness: '大厨锅铲打断冲刺', desc: '第1章首领：50%血量狂暴+召唤小老鼠' },
    boss_cockroach: { id: 'boss_cockroach', name: '蟑螂大王', hp: 4600, hpMult: 38, shield: 400, speed: 28, gold: 200, radius: 56, flying: false, isElite: true, isBoss: true, color: '#4C1D95', accent: '#34D399', fleeLine: '哎呀好烫！', weakness: '怕辣椒灼烧（1.5倍真伤）', desc: '第2章首领：厚重护盾分阶段召唤蟑螂' },
    boss_cat: { id: 'boss_cat', name: '流浪猫女王', hp: 6200, hpMult: 42, shield: 0, speed: 42, gold: 260, radius: 54, flying: false, isElite: true, isBoss: true, color: '#4338CA', accent: '#F472B6', fleeLine: '小鱼干下次再拿！', weakness: '怕冰淇淋冰冻（1.4倍伤）', desc: '第3章首领：跳跃扑晕美食+召唤流浪猫' },
    boss_fly: { id: 'boss_fly', name: '苍蝇军团长', hp: 8000, hpMult: 44, shield: 0, speed: 38, gold: 320, radius: 54, flying: true, isElite: true, isBoss: true, color: '#1E293B', accent: '#6EE7B7', fleeLine: '空中撤退！', weakness: '怕薯条对空与披萨溅射', desc: '第4章首领：高空越过前排并召唤苍蝇群' },
    boss_raccoon: { id: 'boss_raccoon', name: '夜宵大盗浣熊', hp: 11000, hpMult: 45, shield: 600, speed: 34, gold: 450, radius: 58, flying: false, isElite: true, isBoss: true, color: '#1E1B4B', accent: '#38BDF8', fleeLine: '这顿夜宵太硬核了！', weakness: '全流派协同集火', desc: '第5章终极首领：偷取金币并高速轮番冲锋' }
  };

  var ENEMY_CODEX_KEYS = ['rat', 'ant', 'cockroach', 'fly', 'cat', 'snail', 'spider', 'mosquito', 'beetle', 'bat', 'hedgehog', 'crow'];
  var BOSS_CODEX_KEYS = ['boss_rat', 'boss_cockroach', 'boss_cat', 'boss_fly', 'boss_raccoon'];

  var CHAPTER1_LEVELS = [
    { id: 1, name: '第1关 冰箱初夜', hint: '首召优惠：50金币招伙伴，合成变强守冰箱', openSlots: 8, tutorialMode: 'summon', roguelikeThreshold: 999, presetBoard: [{ slotIdx: 0, id: 'food_01', level: 1 }, { slotIdx: 3, id: 'food_02', level: 1 }], winText: '冰箱安全，夜宵完好！', failAdvice: '首召只需50金币！记得多召唤并合出2级美食哦', waves: [{ delay: 1.5, spawns: [{ type: 'rat', count: 4, interval: 1.5 }] }, { delay: 3.0, spawns: [{ type: 'rat', count: 5, interval: 1.0 }, { type: 'ant', count: 4, interval: 0.7 }] }, { delay: 3.0, spawns: [{ type: 'elite_rat', count: 2, interval: 1.8, cols: [0] }, { type: 'rat', count: 10, interval: 0.45 }, { type: 'ant', count: 5, interval: 0.45 }] }] },
    { id: 2, name: '第2关 合成之夜', hint: '合出2级火力翻2.2倍，稳挡坦克鼠', openSlots: 8, tutorialMode: 'merge', roguelikeThreshold: 999, presetBoard: [{ slotIdx: 0, id: 'food_04', level: 1 }, { slotIdx: 1, id: 'food_01', level: 1 }, { slotIdx: 3, id: 'food_02', level: 1 }, { slotIdx: 4, id: 'food_02', level: 1 }], winText: '合成变大，火力全开！', failAdvice: '看到金圈提示时，点“一键合成”或拖拽合并！', waves: [{ delay: 1.2, spawns: [{ type: 'rat', count: 5, interval: 1.1 }] }, { delay: 2.5, spawns: [{ type: 'rat', count: 4, interval: 1.0 }, { type: 'ant', count: 6, interval: 0.6 }] }, { delay: 2.8, spawns: [{ type: 'ant', count: 7, interval: 0.55 }, { type: 'rat', count: 5, interval: 0.9 }] }, { delay: 2.8, spawns: [{ type: 'elite_rat', count: 2, interval: 1.6, cols: [0] }, { type: 'rat', count: 7, interval: 0.7 }] }, { delay: 3.0, spawns: [{ type: 'elite_rat', count: 3, interval: 1.5 }, { type: 'rat', count: 8, interval: 0.65 }] }] },
    { id: 3, name: '第3关 流派之夜', hint: '击退触发三选一并解锁2倍速', openSlots: 8, tutorialMode: 'roguelike', roguelikeThreshold: 12, winText: '流派成型，夜宵稳稳守住！', failAdvice: '触发三选一时优先选攻速或暴击强化！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 4, interval: 1.0 }] }, { delay: 2.5, spawns: [{ type: 'ant', count: 6, interval: 0.6 }] }, { delay: 2.8, spawns: [{ type: 'rat', count: 5, interval: 0.9 }, { type: 'ant', count: 4, interval: 0.65 }] }, { delay: 3.0, spawns: [{ type: 'rat', count: 6, interval: 0.85 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 1, interval: 1.0 }, { type: 'ant', count: 6, interval: 0.6 }] }] },
    { id: 4, name: '第4关 蚂蚁排队', hint: '蚂蚁数量翻倍，快攻清群', openSlots: 8, roguelikeThreshold: 25, winText: '蚂蚁大军全数退散！', failAdvice: '蚂蚁跑得快，优先合成薯条射手清理！', waves: [{ delay: 1.0, spawns: [{ type: 'ant', count: 7, interval: 0.55 }] }, { delay: 2.5, spawns: [{ type: 'ant', count: 8, interval: 0.5 }, { type: 'rat', count: 3, interval: 1.0 }] }, { delay: 2.5, spawns: [{ type: 'ant', count: 10, interval: 0.48 }] }, { delay: 3.0, spawns: [{ type: 'rat', count: 6, interval: 0.8 }, { type: 'ant', count: 6, interval: 0.5 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 1, interval: 1.0 }, { type: 'ant', count: 9, interval: 0.45 }] }] },
    { id: 5, name: '第5关 奶酪争夺', hint: '精英老鼠带护盾，集中合成', openSlots: 8, roguelikeThreshold: 25, winText: '护盾碎了一地，奶酪保住了！', failAdvice: '精英奶酪鼠护盾较厚，多合成高星汉堡队长！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 5, interval: 0.95 }] }, { delay: 2.5, spawns: [{ type: 'elite_rat', count: 1, interval: 1.0 }, { type: 'rat', count: 4, interval: 0.9 }] }, { delay: 3.0, spawns: [{ type: 'ant', count: 8, interval: 0.5 }, { type: 'rat', count: 4, interval: 0.9 }] }, { delay: 3.0, spawns: [{ type: 'elite_rat', count: 2, interval: 2.2 }, { type: 'rat', count: 5, interval: 0.85 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 2, interval: 1.8 }, { type: 'ant', count: 8, interval: 0.5 }] }] },
    { id: 6, name: '第6关 鸡蛋托防线', hint: '双列集中进攻，注意补位', openSlots: 8, roguelikeThreshold: 25, winText: '鸡蛋托完好无损！', failAdvice: '利用手动拖拽把主力移到敌军密集的列！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 6, interval: 0.8, cols: [0, 1] }] }, { delay: 2.5, spawns: [{ type: 'ant', count: 8, interval: 0.48, cols: [2, 3] }] }, { delay: 3.0, spawns: [{ type: 'rat', count: 6, interval: 0.75, cols: [0, 3] }, { type: 'elite_rat', count: 1, cols: [1] }] }, { delay: 3.0, spawns: [{ type: 'ant', count: 9, interval: 0.45 }, { type: 'rat', count: 5, interval: 0.8 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 2, interval: 1.6, cols: [1, 2] }, { type: 'rat', count: 6, interval: 0.75 }] }] },
    { id: 7, name: '第7关 牛奶盒掩体', hint: '护盾蟑螂首次登场，注意破盾', openSlots: 8, roguelikeThreshold: 25, winText: '牛奶盒防线稳如泰山！', failAdvice: '蟑螂兄弟护盾厚，凑齐“肥宅快乐餐”羁绊加攻速！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 6, interval: 0.85 }] }, { delay: 2.5, spawns: [{ type: 'cockroach', count: 2, interval: 1.8 }, { type: 'rat', count: 4, interval: 0.9 }] }, { delay: 3.0, spawns: [{ type: 'ant', count: 9, interval: 0.45 }, { type: 'cockroach', count: 2, interval: 1.8 }] }, { delay: 3.0, spawns: [{ type: 'cockroach', count: 3, interval: 1.5 }, { type: 'rat', count: 6, interval: 0.75 }] }, { delay: 3.5, spawns: [{ type: 'cockroach', count: 3, interval: 1.4 }, { type: 'elite_rat', count: 2, interval: 1.6 }] }] },
    { id: 8, name: '第8关 冷藏室夜战', hint: '苍蝇侦察兵飞跃包子，靠薯条对空', openSlots: 8, roguelikeThreshold: 25, winText: '空中威胁全部清零！', failAdvice: '苍蝇会越过前排包子，保留高星薯条射手优先对空！', waves: [{ delay: 1.0, spawns: [{ type: 'fly', count: 4, interval: 0.9 }, { type: 'rat', count: 4, interval: 0.9 }] }, { delay: 2.5, spawns: [{ type: 'fly', count: 6, interval: 0.75 }, { type: 'ant', count: 6, interval: 0.55 }] }, { delay: 3.0, spawns: [{ type: 'cockroach', count: 2, interval: 1.6 }, { type: 'fly', count: 5, interval: 0.75 }] }, { delay: 3.0, spawns: [{ type: 'fly', count: 7, interval: 0.65 }, { type: 'rat', count: 6, interval: 0.75 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 2, interval: 1.5 }, { type: 'fly', count: 7, interval: 0.6 }] }] },
    { id: 9, name: '第9关 冰箱门前', hint: '全军混合波次，首领即将抵达', openSlots: 8, roguelikeThreshold: 25, winText: '门前清场完毕，迎战大老鼠！', failAdvice: '合理使用“大厨锅铲”拍晕敌群，留足高星单位！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 6, interval: 0.8 }, { type: 'fly', count: 4, interval: 0.9 }] }, { delay: 2.5, spawns: [{ type: 'cockroach', count: 3, interval: 1.4 }, { type: 'ant', count: 8, interval: 0.48 }] }, { delay: 3.0, spawns: [{ type: 'elite_rat', count: 2, interval: 1.5 }, { type: 'fly', count: 6, interval: 0.65 }] }, { delay: 3.0, spawns: [{ type: 'cockroach', count: 3, interval: 1.3 }, { type: 'rat', count: 8, interval: 0.65 }] }, { delay: 3.5, spawns: [{ type: 'elite_rat', count: 3, interval: 1.4 }, { type: 'fly', count: 6, interval: 0.6 }] }] },
    { id: 10, name: '第10关 偷吃大老鼠', hint: '首领战：击退偷吃大老鼠守住冰箱', openSlots: 8, hasBoss: true, roguelikeThreshold: 25, winText: '第一章制霸！解锁辣椒/冰淇淋/披萨/寿司！', failAdvice: '首领冲刺时快用“大厨锅铲”或试用榴莲大炮打断！', waves: [{ delay: 1.0, spawns: [{ type: 'rat', count: 6, interval: 0.8 }, { type: 'ant', count: 6, interval: 0.55 }] }, { delay: 2.5, spawns: [{ type: 'cockroach', count: 2, interval: 1.6 }, { type: 'fly', count: 5, interval: 0.75 }] }, { delay: 3.0, spawns: [{ type: 'elite_rat', count: 2, interval: 1.5 }, { type: 'rat', count: 6, interval: 0.75 }] }, { delay: 3.0, spawns: [{ type: 'cockroach', count: 3, interval: 1.4 }, { type: 'fly', count: 6, interval: 0.65 }] }, { delay: 3.5, isBossWave: true, spawns: [{ type: 'boss_rat', count: 1, cols: [1] }, { type: 'rat', count: 5, interval: 1.1 }] }] }
  ];

  var STAGE2_TITLES = {
    11: '第11关 灶台开火', 12: '第12关 调料瓶阵地', 13: '第13关 案板争夺', 14: '第14关 蒸汽弥漫', 15: '第15关 油锅边缘',
    16: '第16关 铲子防线', 17: '第17关 深夜灶台', 18: '第18关 调料大作战', 19: '第19关 灶台决战前', 20: '第20关 蟑螂大王',
    21: '第21关 餐桌初战', 22: '第22关 台灯之下', 23: '第23关 碗碟阵地', 24: '第24关 筷子防线', 25: '第25关 桌布争夺',
    26: '第26关 夜宵拼盘', 27: '第27关 餐桌夜话', 28: '第28关 月光餐桌', 29: '第29关 餐桌决战前', 30: '第30关 流浪猫女王',
    31: '第31关 外卖柜前', 32: '第32关 取餐码之夜', 33: '第33关 楼道夜战', 34: '第34关 电动车旁', 35: '第35关 小区夜巡',
    36: '第36关 保温箱防线', 37: '第37关 月亮之下', 38: '第38关 柜门防线', 39: '第39关 夜战前夕', 40: '第40关 苍蝇军团长',
    41: '第41关 食堂开张', 42: '第42关 吧台守卫', 43: '第43关 菜单牌下', 44: '第44关 灯笼夜话', 45: '第45关 终极拼盘',
    46: '第46关 食堂后厨', 47: '第47关 凌晨两点', 48: '第48关 天亮之前', 49: '第49关 大盗预告', 50: '第50关 夜宵大盗'
  };

  function buildLevels() {
    var all = [];
    for (var i = 0; i < CHAPTER1_LEVELS.length; i++) {
      var lv1 = Object.assign({}, CHAPTER1_LEVELS[i], { chapter: 1, hpScale: 1.0 });
      all.push(lv1);
    }
    var chapterPools = {
      2: ['rat', 'cockroach', 'spider', 'beetle', 'ant'],
      3: ['cat', 'crow', 'cockroach', 'rat', 'spider'],
      4: ['fly', 'bat', 'hedgehog', 'mosquito', 'crow'],
      5: ['beetle', 'snail', 'cat', 'spider', 'bat', 'hedgehog', 'crow']
    };
    var chapterWin = {
      2: '灶台守住，辣椒和铁锅立大功！',
      3: '餐桌安静，台灯依然温柔亮着！',
      4: '外卖柜守住，外卖夜宵安全到家！',
      5: '天亮啦！深夜食堂大获全胜！'
    };
    var chapterAdvice = {
      2: '蟑螂和甲虫护甲厚，优先合成辣椒酱和寿司！',
      3: '流浪猫扑晕美食，配冰淇淋冰冻+奶茶减速！',
      4: '苍蝇蝙蝠群多，多合成薯条射手与披萨飞盘！',
      5: '终章全流派考验，多利用相邻套餐羁绊与大厨锅铲！'
    };

    for (var id = 11; id <= 50; id++) {
      var ch = Math.ceil(id / 10);
      var sub = ((id - 1) % 10) + 1;
      var chCfg = CHAPTERS[ch - 1];
      var pool = chapterPools[ch];
      var isBoss = sub === 10;
      var waves = [];
      for (var w = 0; w < 5; w++) {
        var eA = pool[(id + w) % pool.length];
        var eB = pool[(id + w + 2) % pool.length];
        var spawns = [
          { type: eA, count: 4 + Math.floor(sub * 0.4) + w, interval: Math.max(0.45, 0.95 - ch * 0.08) },
          { type: eB, count: 2 + Math.floor(w * 0.8), interval: 0.95 }
        ];
        if (isBoss && w === 4) {
          spawns.unshift({ type: chCfg.bossId, count: 1, cols: [1] });
        }
        waves.push({
          delay: w === 0 ? 1.0 : 2.8,
          isBossWave: isBoss && w === 4,
          spawns: spawns
        });
      }
      all.push({
        id: id,
        chapter: ch,
        name: STAGE2_TITLES[id] || ('第' + id + '关'),
        hint: isBoss ? ('首领战：击退' + ENEMIES[chCfg.bossId].name) : (chCfg.name + ' · 推荐合成与流派配合'),
        openSlots: chCfg.openSlots,
        hpScale: chCfg.hpScale,
        hasBoss: isBoss,
        roguelikeThreshold: 25,
        winText: isBoss ? (chCfg.name + '制霸！') : chapterWin[ch],
        failAdvice: chapterAdvice[ch],
        waves: waves
      });
    }
    return all;
  }

  var LEVELS = buildLevels();

  function getLevelConfig(levelId) {
    var idx = Math.max(1, Math.min(50, levelId || 1)) - 1;
    return LEVELS[idx];
  }

  var DECOR_ITEMS = [
    { id: 'fridge_magnet', name: '萌系冰箱贴', slotName: '冰箱门', starCost: 3, ingCost: 5, bonusPct: 2, desc: '全队攻击 +2%，冰箱装点可爱磁贴' },
    { id: 'tablecloth', name: '格子餐桌布', slotName: '餐桌面', starCost: 6, ingCost: 10, bonusPct: 2, desc: '全队攻击 +2%，餐桌铺上暖心格纹布' },
    { id: 'lamp', name: '暖黄小台灯', slotName: '夜灯角', starCost: 9, ingCost: 15, bonusPct: 2, desc: '全队攻击 +2%，深夜厨房洒满暖黄光晕' },
    { id: 'stove', name: '复古瓷砖灶', slotName: '灶台区', starCost: 12, ingCost: 22, bonusPct: 2, desc: '全队攻击 +2%，锅气升腾更加猛烈' },
    { id: 'menu_board', name: '深夜菜单牌', slotName: '招牌墙', starCost: 15, ingCost: 30, bonusPct: 2, desc: '全队攻击 +2%，挂上“今日夜宵”木牌' }
  ];

  var SIGNIN_REWARDS = [
    { day: 1, label: '金币×120+券×2', type: 'coins', amount: 120, tickets: 2 },
    { day: 2, label: '寿司忍者(永久)', type: 'unlock_food', foodId: 'food_08', amount: 1 },
    { day: 3, label: '食材×12', type: 'ingredients', amount: 12 },
    { day: 4, label: '碎片×5', type: 'shards', amount: 5 },
    { day: 5, label: '金币×300', type: 'coins', amount: 300 },
    { day: 6, label: '召唤券×3', type: 'tickets', amount: 3 },
    { day: 7, label: '黄金汉堡王皮肤', type: 'skin', skinId: 'golden_burger', amount: 1 }
  ];

  var IAP_SKUS = [
    { id: 'iap_first_6', title: '大厨破冰礼', priceCny: 6, limitPerAccount: 1, enabled: false },
    { id: 'iap_adfree_forever', title: '终身免广特权卡', priceCny: 30, limitPerAccount: 1, enabled: false },
    { id: 'iap_month_18', title: '夜宵月卡', priceCny: 18, durationDays: 30, enabled: false },
    { id: 'iap_pass_30', title: '深夜食堂战令', priceCny: 30, durationDays: 30, enabled: false },
    { id: 'iap_fund_68', title: '守夜成长基金', priceCny: 68, limitPerAccount: 1, enabled: false },
    { id: 'iap_daily_1', title: '每日特惠补给', priceCny: 1, dailyLimit: 1, enabled: false }
  ];

  var ACHIEVEMENTS = [
    { id: 'ach_merge_10', name: '合成小能手', desc: '累计合成 10 次美食', stat: 'merges', target: 10, rewardCoins: 100, title: '合成大师' },
    { id: 'ach_kill_100', name: '老鼠克星', desc: '累计击退 100 只偷吃怪', stat: 'kills', target: 100, rewardCoins: 150, title: '老鼠克星' },
    { id: 'ach_win_5', name: '夜宵守护者', desc: '累计通关 5 次夜宵保卫战', stat: 'wins', target: 5, rewardCoins: 200, title: '夜宵守护者' },
    { id: 'ach_wok_3', name: '锅气厨神', desc: '累计触发 3 次锅气暴走', stat: 'wokHeis', target: 3, rewardCoins: 180, title: '锅气厨神' },
    { id: 'ach_boss_1', name: '首领终结者', desc: '累计击败 1 次章节首领', stat: 'bossKills', target: 1, rewardCoins: 250, title: '首领终结者' },
    { id: 'ach_endless_8', name: '熬夜冠军', desc: '无尽守夜达到第 8 波', stat: 'endlessBest', target: 8, rewardCoins: 300, title: '熬夜冠军' }
  ];

  function getDailyChallengeConfig(dateStr) {
    var ds = dateStr || new Date().toISOString().slice(0, 10);
    var hash = 0;
    for (var i = 0; i < ds.length; i++) {
      hash = (hash * 31 + ds.charCodeAt(i)) >>> 0;
    }
    var themes = [
      { title: '特辣夜宵挑战', pool: ['rat', 'cockroach', 'beetle', 'spider'], boss: 'boss_cockroach', ch: 2 },
      { title: '冰爽甜品挑战', pool: ['cat', 'hedgehog', 'ant', 'rat'], boss: 'boss_cat', ch: 3 },
      { title: '空中突袭挑战', pool: ['fly', 'mosquito', 'bat', 'crow'], boss: 'boss_fly', ch: 4 },
      { title: '全员大乱斗', pool: ['rat', 'cockroach', 'cat', 'fly', 'crow'], boss: 'boss_rat', ch: 1 }
    ];
    var pick = themes[hash % themes.length];
    var waves = [];
    for (var w = 0; w < 5; w++) {
      var spawns = [
        { type: pick.pool[(w) % pick.pool.length], count: 5 + w, interval: 0.72 },
        { type: pick.pool[(w + 1) % pick.pool.length], count: 3 + w, interval: 0.85 }
      ];
      if (w === 4) spawns.unshift({ type: pick.boss, count: 1, cols: [1] });
      waves.push({ delay: w === 0 ? 1.0 : 2.5, isBossWave: w === 4, spawns: spawns });
    }
    return {
      id: 901,
      date: ds,
      chapter: pick.ch,
      name: '今日菜单 · ' + pick.title,
      hint: '全服同种子挑战，赢取限定食材与碎片',
      openSlots: 12,
      hpScale: 1.4,
      hasBoss: true,
      roguelikeThreshold: 18,
      winText: '今日菜单挑战大成功！限定食材已入账！',
      failAdvice: '每日挑战失败可看广告重试1次，试试调整阵位！',
      rewardCoins: 220,
      rewardIngredients: 15,
      rewardShards: 4,
      waves: waves
    };
  }

  var RARITY_STYLES = {
    common: { label: '普通', color: '#E5E7EB', border: '#9CA3AF', text: '#374151' },
    rare: { label: '稀有', color: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
    epic: { label: '史诗', color: '#F3E8FF', border: '#A855F7', text: '#6B21A8' },
    legendary: { label: '传说', color: '#FEF3C7', border: '#F59E0B', text: '#B45309' }
  };

  var CATEGORY_META = {
    spicy: { label: '辣味流', icon: '🌶️', color: '#EF4444' },
    freeze: { label: '冰冻流', icon: '❄️', color: '#38BDF8' },
    crit: { label: '暴击流', icon: '⚡', color: '#F59E0B' },
    economy: { label: '经济流', icon: '🪙', color: '#10B981' },
    general: { label: '通用流', icon: '🍳', color: '#8B5CF6' }
  };

  var ROGUELIKE_POOL = [
    { id: 'rg_spicy_team', category: 'spicy', archetype: 'flame', name: '热辣浇头', desc: '全队普攻附带每秒6点灼烧（叠3层）', rarity: 'rare', isAttackBuff: true, effect: { teamBurnDps: 6 } },
    { id: 'rg_spicy_boost', category: 'spicy', archetype: 'flame', name: '特辣猛火', desc: '灼烧伤害提升 +35%，持续时间 +2秒', rarity: 'epic', isAttackBuff: true, requiresBurn: true, effect: { burnBonusPct: 0.35, burnDurationBonus: 2 } },
    { id: 'rg_freeze_slow', category: 'freeze', archetype: 'frost', name: '加冰去糖', desc: '减速效果提升 +20%，持续 +1秒', rarity: 'common', isAttackBuff: false, effect: { slowBonusPct: 0.2, slowDurationBonus: 1 } },
    { id: 'rg_freeze_chance', category: 'freeze', archetype: 'frost', name: '急冻冰镇', desc: '全队攻击有 +15% 概率冰冻敌人1秒', rarity: 'epic', isAttackBuff: false, effect: { freezeChanceBonus: 0.15 } },
    { id: 'rg_crit_rate', category: 'crit', archetype: 'crit', name: '精准点穴', desc: '全队暴击率 +10%，暴击伤害 +50%', rarity: 'rare', isAttackBuff: true, effect: { critChanceBonus: 0.1, critDmgBonus: 0.5 } },
    { id: 'rg_crit_boss', category: 'crit', archetype: 'crit', name: '大厨特训', desc: '对精英与首领伤害 +25%，暴击率 +8%', rarity: 'legendary', isAttackBuff: true, effect: { bossDmgBonus: 0.25, critChanceBonus: 0.08 } },
    { id: 'rg_eco_discount', category: 'economy', archetype: 'swarm', name: '批发进货', desc: '召唤价格降低 20%，击退金币 +30%', rarity: 'rare', isAttackBuff: false, effect: { summonDiscount: 0.2, goldGainBonus: 0.3 } },
    { id: 'rg_eco_merge', category: 'economy', archetype: 'swarm', name: '合家欢返利', desc: '每次合成返还 20 金币，立即 +80 金币', rarity: 'epic', isAttackBuff: false, effect: { mergeRefund: 20, instantGold: 80 } },
    { id: 'rg_gen_atk', category: 'general', archetype: 'flame', name: '加量不加价', desc: '全队攻击力 +20%', rarity: 'common', isAttackBuff: true, effect: { teamAtkBonus: 0.2 } },
    { id: 'rg_gen_aspd', category: 'general', archetype: 'crit', name: '极速出餐', desc: '全队攻击速度 +15%', rarity: 'common', isAttackBuff: true, effect: { teamAspdBonus: 0.15 } },
    { id: 'rg_gen_spatula', category: 'general', archetype: 'swarm', name: '铁锅神手', desc: '大厨锅铲冷却 -30%，并立即刷新冷却', rarity: 'rare', isAttackBuff: false, effect: { spatulaCdReduce: 0.3, resetSpatula: true } },
    { id: 'rg_gen_upgrade', category: 'general', archetype: 'crit', name: '主厨特调', desc: '随机 1 名场上美食免费升 1 级（最高5级）', rarity: 'legendary', isAttackBuff: false, effect: { freeUpgradeOne: true } },
    { id: 'rg_chili_wide', category: 'spicy', archetype: 'flame', name: '烈焰加宽', desc: '辣椒火焰柱宽度 +50%，喷火时间 +1.5秒', rarity: 'epic', isAttackBuff: true, requiresFood: 'food_05', effect: { flameWidthBonus: 0.5, flameDurBonus: 1.5 } },
    { id: 'rg_baozi_extra', category: 'general', archetype: 'swarm', name: '蒸笼加倍', desc: '包子肉盾每次多召唤 +1 个小笼包小弟', rarity: 'rare', isAttackBuff: false, requiresFood: 'food_04', effect: { extraMinions: 1 } },
    { id: 'rg_milktea_laser', category: 'freeze', archetype: 'frost', name: '高压奶茶光束', desc: '奶茶法师发射贯穿全列粗壮激光，伤害 +30%', rarity: 'epic', isAttackBuff: true, requiresFood: 'food_03', effect: { milkteaLaser: true, teamAtkBonus: 0.08 } },
    { id: 'rg_pizza_giant', category: 'crit', archetype: 'crit', name: '巨无霸飞盘', desc: '披萨飞盘体积 +45%，怪群弹跳次数 +3 次', rarity: 'legendary', isAttackBuff: true, requiresFood: 'food_07', effect: { pizzaSizeBonus: 0.45, pizzaBounceBonus: 3 } },
    { id: 'rg_flame_nova', category: 'spicy', archetype: 'flame', name: '烈焰爆燃', desc: '灼烧叠满3层触发范围爆燃伤害', rarity: 'legendary', isAttackBuff: true, requiresBurn: true, effect: { flameNova: true } },
    { id: 'rg_frost_shatter', category: 'freeze', archetype: 'frost', name: '碎冰暴击', desc: '对冰冻目标暴击伤害 +100%', rarity: 'epic', isAttackBuff: true, effect: { frostShatterBonus: 1.0 } },
    { id: 'rg_swarm_boom', category: 'general', archetype: 'swarm', name: '连环自爆', desc: '小笼包血量移速 +50%，阵亡强力眩晕击退', rarity: 'epic', isAttackBuff: false, requiresFood: 'food_04', effect: { minionBoostPct: 0.5, minionStunBonus: 0.6 } },
    { id: 'rg_crit_execute', category: 'crit', archetype: 'crit', name: '处决一击', desc: '暴击附带目标已损生命 6% 额外伤害', rarity: 'legendary', isAttackBuff: true, effect: { critExecutePct: 0.06 } }
  ];

  function getFoodAtk(foodId, level) {
    var cfg = FOODS[foodId];
    if (!cfg) return 10;
    var lv = Math.max(1, Math.min(5, level || 1));
    return Math.round(cfg.baseAtk * (MERGE_ATK_MULTS[lv - 1] || Math.pow(2, lv - 1)));
  }

  function getFoodAspd(foodId, level) {
    var cfg = FOODS[foodId];
    if (!cfg) return 1.0;
    var lv = Math.max(1, Math.min(5, level || 1));
    return Number((cfg.baseAspd * (1 + (lv - 1) * 0.05)).toFixed(3));
  }

  return {
    CANVAS: CANVAS,
    GRID: GRID,
    LAYOUT: LAYOUT,
    MonetizationConfig: MonetizationConfig,
    AssetManifest: AssetManifest,
    AvailableExternalAssets: AvailableExternalAssets,
    CHAPTER_TERRAIN: CHAPTER_TERRAIN,
    STAR_CHESTS: STAR_CHESTS,
    CHAPTERS: CHAPTERS,
    FOODS: FOODS,
    STARTER_POOL: STARTER_POOL,
    SYNERGIES: SYNERGIES,
    ENEMIES: ENEMIES,
    ENEMY_CODEX_KEYS: ENEMY_CODEX_KEYS,
    BOSS_CODEX_KEYS: BOSS_CODEX_KEYS,
    CHAPTER1_LEVELS: CHAPTER1_LEVELS,
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig,
    DECOR_ITEMS: DECOR_ITEMS,
    SIGNIN_REWARDS: SIGNIN_REWARDS,
    IAP_SKUS: IAP_SKUS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    getDailyChallengeConfig: getDailyChallengeConfig,
    RARITY_STYLES: RARITY_STYLES,
    CATEGORY_META: CATEGORY_META,
    ROGUELIKE_POOL: ROGUELIKE_POOL,
    SUMMON_ECONOMY: SUMMON_ECONOMY,
    getSummonCostByCount: getSummonCostByCount,
    MERGE_ATK_MULTS: MERGE_ATK_MULTS,
    getLevelNormalHp: getLevelNormalHp,
    getFoodAtk: getFoodAtk,
    getFoodAspd: getFoodAspd
  };
});
