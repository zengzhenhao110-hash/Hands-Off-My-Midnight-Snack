(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Config = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var APP_VERSION = 'v1.12.1';

  var CANVAS = {
    WIDTH: 750,
    HEIGHT: 1334
  };

  var GRID = {
    COLS: 6,
    ROWS: 7,
    START_X: 81,
    START_Y: 192,
    CELL_W: 98,
    CELL_H: 120,
    GAP_X: 0,
    GAP_Y: 0,
    COL_CENTERS: [130, 228, 326, 424, 522, 620]
  };

  var LAYOUT = {
    TOP_HUD_H: 146,
    BOSS_BAR_Y: 148,
    ENEMY_SPAWN_Y: 180,
    ESCAPE_Y: 178,
    BATTLE_TOP_Y: 178,
    SNACK_LINE_Y: 1052,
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
        AD_09: 'adunit-wx-lv5boost-placeholder',
        AD_10: 'adunit-wx-skin-placeholder',
        AD_11: 'adunit-wx-gacha-placeholder'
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
        AD_09: 'adunit-tt-lv5boost-placeholder',
        AD_10: 'adunit-tt-skin-placeholder',
        AD_11: 'adunit-tt-gacha-placeholder'
      }
    },
    AD_LIMITS: {
      AD_01: 1,
      AD_02: 1,
      AD_03: 1,
      AD_04: 1,
      AD_05: 1,
      AD_06: 1,
      AD_07: 3,
      AD_08: 1,
      AD_09: 1,
      AD_10: 12,
      AD_11: 5
    },
    AD_DAILY_GLOBAL_LIMIT: 25,
    AD_META: {
      AD_01: { title: '请大厨紧急救场', desc: '恢复3份夜宵 + 全屏锅铲清怪 + 10秒攻速翻倍' },
      AD_02: { title: '夜宵战利品翻倍', desc: '本局金币与食材翻倍（30%概率暴击3倍！）' },
      AD_03: { title: '流派菜单刷新', desc: '重新抽取 3 张强化卡' },
      AD_04: { title: '传说时刻·全员都要', desc: '本轮 3 张强化卡全部带走' },
      AD_05: { title: '限定助战·榴莲大炮', desc: '本局立刻派出 3 级榴莲大炮助战' },
      AD_06: { title: '离线厨房收益翻倍', desc: '离线产出金币 × 2' },
      AD_07: { title: '免费补给箱', desc: '领取 1 张召唤券 + 2 皮肤碎片 + 80 金币' },
      AD_08: { title: '每日菜单重试', desc: '获得今日菜单额外挑战机会 1 次' },
      AD_09: { title: '缺1合5星免费补位', desc: '立即空降同款4级美食凑齐满星' },
      AD_10: { title: '皮肤衣橱解锁进度', desc: '看广告累计免费解锁限定皮肤' },
      AD_11: { title: '深夜美食扭蛋机', desc: '看视频免费扭蛋1次（每5次必出完整皮肤）' }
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
      bg_endless_rooftop: 'assets/bg/bg_endless_rooftop.jpg',
      bg_subpage_tavern: 'assets/bg/bg_subpage_tavern.jpg',
      home_kitchen: 'assets/bg/home_kitchen.jpg',
      home_lobby_vip: 'assets/bg/home_lobby_vip.jpg',
      home_night_market: 'assets/bg/home_night_market.jpg',
      home_hotpot_hall: 'assets/bg/home_hotpot_hall.jpg',
      home_sakura_izakaya: 'assets/bg/home_sakura_izakaya.jpg',
      home_snow_oden: 'assets/bg/home_snow_oden.jpg'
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
      food_13: 'assets/foods/food_13.png',
      food_14: 'assets/foods/food_14.png',
      food_15: 'assets/foods/food_15.png',
      food_16: 'assets/foods/food_16.png',
      food_17: 'assets/foods/food_17.png',
      food_18: 'assets/foods/food_18.png',
      minion_bun: 'assets/foods/minion_bun.png',
      minion_shrimp: 'assets/foods/minion_shrimp.png',
      minion_brazier: 'assets/foods/minion_brazier.png'
    },
    foodEvolutions: {
      food_01_lv2: 'assets/foods/food_01_lv2.png',
      food_01_lv3: 'assets/foods/food_01_lv3.png',
      food_01_lv4: 'assets/foods/food_01_lv4.png',
      food_01_lv5: 'assets/foods/food_01_lv5.png',
      food_02_lv2: 'assets/foods/food_02_lv2.png',
      food_02_lv3: 'assets/foods/food_02_lv3.png',
      food_02_lv4: 'assets/foods/food_02_lv4.png',
      food_02_lv5: 'assets/foods/food_02_lv5.png',
      food_03_lv2: 'assets/foods/food_03_lv2.png',
      food_03_lv3: 'assets/foods/food_03_lv3.png',
      food_03_lv4: 'assets/foods/food_03_lv4.png',
      food_03_lv5: 'assets/foods/food_03_lv5.png',
      food_04_lv2: 'assets/foods/food_04_lv2.png',
      food_04_lv3: 'assets/foods/food_04_lv3.png',
      food_04_lv4: 'assets/foods/food_04_lv4.png',
      food_04_lv5: 'assets/foods/food_04_lv5.png',
      food_05_lv2: 'assets/foods/food_05_lv2.png',
      food_05_lv3: 'assets/foods/food_05_lv3.png',
      food_05_lv4: 'assets/foods/food_05_lv4.png',
      food_05_lv5: 'assets/foods/food_05_lv5.png',
      food_06_lv2: 'assets/foods/food_06_lv2.png',
      food_06_lv3: 'assets/foods/food_06_lv3.png',
      food_06_lv4: 'assets/foods/food_06_lv4.png',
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
      food_12_lv5: 'assets/foods/food_12_lv5.png',
      food_13_lv3: 'assets/foods/food_13_lv3.png',
      food_13_lv5: 'assets/foods/food_13_lv5.png',
      food_14_lv3: 'assets/foods/food_14_lv3.png',
      food_14_lv5: 'assets/foods/food_14_lv5.png',
      food_15_lv3: 'assets/foods/food_15_lv3.png',
      food_15_lv5: 'assets/foods/food_15_lv5.png',
      food_16_lv3: 'assets/foods/food_16_lv3.png',
      food_16_lv5: 'assets/foods/food_16_lv5.png',
      food_17_lv3: 'assets/foods/food_17_lv3.png',
      food_17_lv5: 'assets/foods/food_17_lv5.png',
      food_18_lv3: 'assets/foods/food_18_lv3.png',
      food_18_lv5: 'assets/foods/food_18_lv5.png'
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
      gecko: 'assets/enemies/gecko.png',
      pigeon: 'assets/enemies/pigeon.png',
      stray_dog: 'assets/enemies/stray_dog.png',
      moth: 'assets/enemies/moth.png',
      frog: 'assets/enemies/frog.png',
      crab_thief: 'assets/enemies/crab_thief.png',
      squirrel: 'assets/enemies/squirrel.png',
      weasel: 'assets/enemies/weasel.png',
      slime_oil: 'assets/enemies/slime_oil.png',
      seagull: 'assets/enemies/seagull.png',
      centipede: 'assets/enemies/centipede.png',
      hamster_roll: 'assets/enemies/hamster_roll.png',
      boss_rat: 'assets/enemies/boss_rat.png',
      boss_cockroach: 'assets/enemies/boss_cockroach.png',
      boss_cat: 'assets/enemies/boss_cat.png',
      boss_fly: 'assets/enemies/boss_fly.png',
      boss_raccoon: 'assets/enemies/boss_raccoon.png',
      boss_dog: 'assets/enemies/boss_dog.png',
      boss_seagull: 'assets/enemies/boss_seagull.png',
      boss_octopus: 'assets/enemies/boss_octopus.png',
      boss_gourmet_king: 'assets/enemies/boss_gourmet_king.png'
    },
    ui: {
      badge_role_crispy: 'assets/ui/badge_role_crispy.png',
      badge_role_flavor: 'assets/ui/badge_role_flavor.png',
      badge_role_staple: 'assets/ui/badge_role_staple.png',
      badge_role_wok: 'assets/ui/badge_role_wok.png',
      bowl_base: 'assets/ui/bowl_base.png',
      chef_girl: 'assets/ui/chef_girl.png',
      chef_girl_cheer: 'assets/ui/chef_girl_cheer.png',
      chef_girl_happy: 'assets/ui/chef_girl_happy.png',
      chef_girl_shock: 'assets/ui/chef_girl_shock.png',
      chef_spatula: 'assets/ui/chef_spatula.png',
      greedy_cat: 'assets/ui/greedy_cat.png',
      home_banner_ribbon: 'assets/ui/home_banner_ribbon.png',
      home_btn_play: 'assets/ui/home_btn_play.png',
      home_dock_bar: 'assets/ui/home_dock_bar.png',
      home_stage_podium: 'assets/ui/home_stage_podium.png',
      icon_adfree_ticket: 'assets/ui/icon_adfree_ticket.png',
      icon_boss_crown: 'assets/ui/icon_boss_crown.png',
      icon_cat_crit: 'assets/ui/icon_cat_crit.png',
      icon_cat_econ: 'assets/ui/icon_cat_econ.png',
      icon_cat_frost: 'assets/ui/icon_cat_frost.png',
      icon_cat_spicy: 'assets/ui/icon_cat_spicy.png',
      icon_dps_crown: 'assets/ui/icon_dps_crown.png',
      icon_enemy_head: 'assets/ui/icon_enemy_head.png',
      icon_home_theme: 'assets/ui/icon_home_theme.png',
      icon_music_jukebox: 'assets/ui/icon_music_jukebox.png',
      icon_nav_achieve: 'assets/ui/icon_nav_achieve.png',
      icon_nav_checkin: 'assets/ui/icon_nav_checkin.png',
      icon_nav_codex: 'assets/ui/icon_nav_codex.png',
      icon_nav_daily: 'assets/ui/icon_nav_daily.png',
      icon_nav_gacha: 'assets/ui/icon_nav_gacha.png',
      icon_nav_guide: 'assets/ui/icon_nav_guide.png',
      icon_nav_kitchen: 'assets/ui/icon_nav_kitchen.png',
      icon_nav_shop: 'assets/ui/icon_nav_shop.png',
      icon_pack_pass: 'assets/ui/icon_pack_pass.png',
      icon_pack_starter: 'assets/ui/icon_pack_starter.png',
      icon_reward_coins_l: 'assets/ui/icon_reward_coins_l.png',
      icon_reward_coins_s: 'assets/ui/icon_reward_coins_s.png',
      icon_reward_ingredients: 'assets/ui/icon_reward_ingredients.png',
      icon_reward_shards: 'assets/ui/icon_reward_shards.png',
      icon_reward_skin_burger: 'assets/ui/icon_reward_skin_burger.png',
      icon_reward_ticket: 'assets/ui/icon_reward_ticket.png',
      icon_reward_title_badge: 'assets/ui/icon_reward_title_badge.png',
      icon_talent_atk: 'assets/ui/icon_talent_atk.png',
      icon_talent_gold: 'assets/ui/icon_talent_gold.png',
      icon_talent_slot: 'assets/ui/icon_talent_slot.png',
      icon_tip_bulb: 'assets/ui/icon_tip_bulb.png',
      icon_top_coin: 'assets/ui/icon_top_coin.png',
      icon_top_gem: 'assets/ui/icon_top_gem.png',
      icon_top_meat: 'assets/ui/icon_top_meat.png',
      icon_top_star: 'assets/ui/icon_top_star.png',
      icon_wave_flag: 'assets/ui/icon_wave_flag.png',
      icon_wokhei: 'assets/ui/icon_wokhei.png',
      logo_title: 'assets/ui/logo_title.png',
      star_chest: 'assets/ui/star_chest.png',
      supply_box: 'assets/ui/supply_box.png',
      ui_3d_turntable: 'assets/ui/ui_3d_turntable.png',
      ui_bgm_bar_frame: 'assets/ui/ui_bgm_bar_frame.png',
      ui_boss_alert_frame: 'assets/ui/ui_boss_alert_frame.png',
      ui_bounty_wanted_card: 'assets/ui/ui_bounty_wanted_card.png',
      ui_btn_arrow_left: 'assets/ui/ui_btn_arrow_left.png',
      ui_btn_arrow_right: 'assets/ui/ui_btn_arrow_right.png',
      ui_btn_azure: 'assets/ui/ui_btn_azure.png',
      ui_btn_crimson: 'assets/ui/ui_btn_crimson.png',
      ui_btn_gold: 'assets/ui/ui_btn_gold.png',
      ui_btn_jade: 'assets/ui/ui_btn_jade.png',
      ui_btn_wood_pill: 'assets/ui/ui_btn_wood_pill.png',
      ui_btn_wood_sq: 'assets/ui/ui_btn_wood_sq.png',
      ui_card_common_wood: 'assets/ui/ui_card_common_wood.png',
      ui_card_elem_crit: 'assets/ui/ui_card_elem_crit.png',
      ui_card_elem_economy: 'assets/ui/ui_card_elem_economy.png',
      ui_card_elem_freeze: 'assets/ui/ui_card_elem_freeze.png',
      ui_card_elem_general: 'assets/ui/ui_card_elem_general.png',
      ui_card_elem_spicy: 'assets/ui/ui_card_elem_spicy.png',
      ui_card_epic_wood: 'assets/ui/ui_card_epic_wood.png',
      ui_card_legend_wood: 'assets/ui/ui_card_legend_wood.png',
      ui_card_legendary_frame: 'assets/ui/ui_card_legendary_frame.png',
      ui_card_level_boss: 'assets/ui/ui_card_level_boss.png',
      ui_card_level_lock: 'assets/ui/ui_card_level_lock.png',
      ui_card_level_open: 'assets/ui/ui_card_level_open.png',
      ui_ch_preview_1: 'assets/ui/ui_ch_preview_1.png',
      ui_ch_preview_2: 'assets/ui/ui_ch_preview_2.png',
      ui_ch_preview_3: 'assets/ui/ui_ch_preview_3.png',
      ui_ch_preview_4: 'assets/ui/ui_ch_preview_4.png',
      ui_ch_preview_5: 'assets/ui/ui_ch_preview_5.png',
      ui_ch_preview_6: 'assets/ui/ui_ch_preview_6.png',
      ui_ch_preview_7: 'assets/ui/ui_ch_preview_7.png',
      ui_ch_preview_8: 'assets/ui/ui_ch_preview_8.png',
      ui_chest_bronze: 'assets/ui/ui_chest_bronze.png',
      ui_chest_gold: 'assets/ui/ui_chest_gold.png',
      ui_chest_silver: 'assets/ui/ui_chest_silver.png',
      ui_daily_menu_board: 'assets/ui/ui_daily_menu_board.png',
      ui_decor_curtain: 'assets/ui/ui_decor_curtain.png',
      ui_decor_lamp: 'assets/ui/ui_decor_lamp.png',
      ui_decor_magnet: 'assets/ui/ui_decor_magnet.png',
      ui_decor_wall: 'assets/ui/ui_decor_wall.png',
      ui_dps_badge_frame: 'assets/ui/ui_dps_badge_frame.png',
      ui_dps_level_tag: 'assets/ui/ui_dps_level_tag.png',
      ui_dps_podium: 'assets/ui/ui_dps_podium.png',
      ui_gacha_capsule_gold: 'assets/ui/ui_gacha_capsule_gold.png',
      ui_gacha_capsule_purple: 'assets/ui/ui_gacha_capsule_purple.png',
      ui_gacha_machine: 'assets/ui/ui_gacha_machine.png',
      ui_guide_header: 'assets/ui/ui_guide_header.png',
      ui_header_wood: 'assets/ui/ui_header_wood.png',
      ui_mascot_cushion: 'assets/ui/ui_mascot_cushion.png',
      ui_name_plaque: 'assets/ui/ui_name_plaque.png',
      ui_panel_scroll: 'assets/ui/ui_panel_scroll.png',
      ui_praise_ribbon: 'assets/ui/ui_praise_ribbon.png',
      ui_rank_bronze: 'assets/ui/ui_rank_bronze.png',
      ui_rank_gold: 'assets/ui/ui_rank_gold.png',
      ui_rank_silver: 'assets/ui/ui_rank_silver.png',
      ui_reward_slot_gold: 'assets/ui/ui_reward_slot_gold.png',
      ui_reward_slot_normal: 'assets/ui/ui_reward_slot_normal.png',
      ui_stamp_defeat: 'assets/ui/ui_stamp_defeat.png',
      ui_stamp_victory: 'assets/ui/ui_stamp_victory.png',
      ui_tutorial_hand: 'assets/ui/ui_tutorial_hand.png',
      ui_wardrobe_stage: 'assets/ui/ui_wardrobe_stage.png',
      wave_bar_frame: 'assets/ui/wave_bar_frame.png',
      wood_shelf: 'assets/ui/wood_shelf.jpg'
    },
    props: {
      prop_milk: 'assets/props/prop_milk.png',
      prop_egg: 'assets/props/prop_egg.png',
      prop_breakable_egg: 'assets/props/prop_breakable_egg.png',
      prop_end_arch: 'assets/props/prop_end_arch.png',
      prop_snack_dome: 'assets/props/prop_snack_dome.png',
      prop_pot: 'assets/props/prop_pot.png',
      prop_bowl: 'assets/props/prop_bowl.png',
      prop_locker: 'assets/props/prop_locker.png',
      prop_barrel: 'assets/props/prop_barrel.png',
      prop_bbq_grill: 'assets/props/prop_bbq_grill.png',
      prop_beer_crate: 'assets/props/prop_beer_crate.png',
      prop_cake_box: 'assets/props/prop_cake_box.png',
      prop_cheese_block: 'assets/props/prop_cheese_block.png',
      prop_cutting_board: 'assets/props/prop_cutting_board.png',
      prop_hotpot_cauldron: 'assets/props/prop_hotpot_cauldron.png',
      prop_ice_cooler: 'assets/props/prop_ice_cooler.png',
      prop_lantern_post: 'assets/props/prop_lantern_post.png',
      prop_ramen_pot: 'assets/props/prop_ramen_pot.png',
      prop_soda_pack: 'assets/props/prop_soda_pack.png',
      prop_soy_jug: 'assets/props/prop_soy_jug.png',
      prop_spice_rack: 'assets/props/prop_spice_rack.png',
      road_end_tray: 'assets/props/road_end_tray.png',
      road_start_gate: 'assets/props/road_start_gate.png',
      road_tex_fridge: 'assets/props/road_tex_fridge.png',
      road_tex_izakaya: 'assets/props/road_tex_izakaya.png',
      road_tex_market: 'assets/props/road_tex_market.png',
      road_tex_stove: 'assets/props/road_tex_stove.png',
      slot_ice_lock: 'assets/props/slot_ice_lock.png',
      slot_pad_locked: 'assets/props/slot_pad_locked.png',
      slot_pad_normal: 'assets/props/slot_pad_normal.png',
      slot_buff_atk: 'assets/props/slot_buff_atk.png',
      slot_buff_aspd: 'assets/props/slot_buff_aspd.png',
      slot_buff_crit: 'assets/props/slot_buff_crit.png',
      slot_buff_range: 'assets/props/slot_buff_range.png',
      tile_conveyor: 'assets/props/tile_conveyor.png',
      tile_frost_pad: 'assets/props/tile_frost_pad.png',
      tile_oil_slick: 'assets/props/tile_oil_slick.png',
      tile_spice_pad: 'assets/props/tile_spice_pad.png',
      tile_teleport_a: 'assets/props/tile_teleport_a.png',
      tile_teleport_b: 'assets/props/tile_teleport_b.png'
    },
    snacks: {
      snack_burger: 'assets/snacks/snack_burger.png',
      snack_onigiri: 'assets/snacks/snack_onigiri.png',
      snack_fries: 'assets/snacks/snack_fries.png',
      snack_milktea: 'assets/snacks/snack_milktea.png',
      snack_baozi: 'assets/snacks/snack_baozi.png',
      snack_crayfish: 'assets/snacks/snack_crayfish.png',
      snack_hotpot: 'assets/snacks/snack_hotpot.png',
      snack_ramen: 'assets/snacks/snack_ramen.png',
      snack_skewer: 'assets/snacks/snack_skewer.png'
    },
    vfx: {
      proj_punch_wave: 'assets/vfx/proj_punch_wave.png',
      proj_fry_arrow: 'assets/vfx/proj_fry_arrow.png',
      proj_boba_pearl: 'assets/vfx/proj_boba_pearl.png',
      proj_pizza_disc: 'assets/vfx/proj_pizza_disc.png',
      proj_sushi_slash: 'assets/vfx/proj_sushi_slash.png',
      proj_durian_bomb: 'assets/vfx/proj_durian_bomb.png',
      proj_claw_snap: 'assets/vfx/proj_claw_snap.png',
      proj_dumpling_twin: 'assets/vfx/proj_dumpling_twin.png',
      proj_flame_wave: 'assets/vfx/proj_flame_wave.png',
      proj_ice_nova: 'assets/vfx/proj_ice_nova.png',
      proj_ice_shard: 'assets/vfx/proj_ice_shard.png',
      proj_noodle_boom: 'assets/vfx/proj_noodle_boom.png',
      proj_noodle_whip: 'assets/vfx/proj_noodle_whip.png',
      proj_oyster_beam: 'assets/vfx/proj_oyster_beam.png',
      proj_skewer_flame: 'assets/vfx/proj_skewer_flame.png',
      proj_tofu_cloud: 'assets/vfx/proj_tofu_cloud.png',
      vfx_boss_aura: 'assets/vfx/vfx_boss_aura.png',
      vfx_chest_open_glow: 'assets/vfx/vfx_chest_open_glow.png',
      vfx_coin_glow: 'assets/vfx/vfx_coin_glow.png',
      vfx_coin_shower: 'assets/vfx/vfx_coin_shower.png',
      vfx_crit_burst: 'assets/vfx/vfx_crit_burst.png',
      vfx_debris_shards: 'assets/vfx/vfx_debris_shards.png',
      vfx_enemy_bite: 'assets/vfx/vfx_enemy_bite.png',
      vfx_enemy_ink: 'assets/vfx/vfx_enemy_ink.png',
      vfx_enemy_shockwave: 'assets/vfx/vfx_enemy_shockwave.png',
      vfx_enemy_web: 'assets/vfx/vfx_enemy_web.png',
      vfx_fire_trail: 'assets/vfx/vfx_fire_trail.png',
      vfx_fly_feather: 'assets/vfx/vfx_fly_feather.png',
      vfx_heal_heart: 'assets/vfx/vfx_heal_heart.png',
      vfx_hit_element: 'assets/vfx/vfx_hit_element.png',
      vfx_hit_shield: 'assets/vfx/vfx_hit_shield.png',
      vfx_hit_spark: 'assets/vfx/vfx_hit_spark.png',
      vfx_ko_flash: 'assets/vfx/vfx_ko_flash.png',
      vfx_lightning_arc: 'assets/vfx/vfx_lightning_arc.png',
      vfx_merge_ring: 'assets/vfx/vfx_merge_ring.png',
      vfx_poison_bubble: 'assets/vfx/vfx_poison_bubble.png',
      vfx_punch_wind: 'assets/vfx/vfx_punch_wind.png',
      vfx_shop_burst: 'assets/vfx/vfx_shop_burst.png',
      vfx_skin_aura_dragon: 'assets/vfx/vfx_skin_aura_dragon.png',
      vfx_skin_aura_frost: 'assets/vfx/vfx_skin_aura_frost.png',
      vfx_skin_aura_galaxy: 'assets/vfx/vfx_skin_aura_galaxy.png',
      vfx_skin_aura_neon: 'assets/vfx/vfx_skin_aura_neon.png',
      vfx_slime_trail: 'assets/vfx/vfx_slime_trail.png',
      vfx_spatula_slam: 'assets/vfx/vfx_spatula_slam.png',
      vfx_status_dizzy: 'assets/vfx/vfx_status_dizzy.png',
      vfx_steal_sweat: 'assets/vfx/vfx_steal_sweat.png',
      vfx_synergy_link: 'assets/vfx/vfx_synergy_link.png',
      vfx_upgrade_arrow: 'assets/vfx/vfx_upgrade_arrow.png',
      vfx_walk_dust: 'assets/vfx/vfx_walk_dust.png',
      vfx_wokhei_aura: 'assets/vfx/vfx_wokhei_aura.png'
    },
    skins: {
      acc_food_dragon: 'assets/skins/acc_food_dragon.png',
      acc_food_frost: 'assets/skins/acc_food_frost.png',
      acc_food_galaxy: 'assets/skins/acc_food_galaxy.png',
      acc_food_neon: 'assets/skins/acc_food_neon.png',
      hat_mecha: 'assets/skins/hat_mecha.png',
      hat_ninja: 'assets/skins/hat_ninja.png',
      hat_pirate: 'assets/skins/hat_pirate.png',
      hat_wealth: 'assets/skins/hat_wealth.png',
      skin_enemy_rat_mecha: 'assets/skins/skin_enemy_rat_mecha.png',
      skin_enemy_rat_ninja: 'assets/skins/skin_enemy_rat_ninja.png',
      skin_enemy_rat_pirate: 'assets/skins/skin_enemy_rat_pirate.png',
      skin_enemy_rat_wealth: 'assets/skins/skin_enemy_rat_wealth.png',
      skin_food_01_dragon: 'assets/skins/skin_food_01_dragon.png',
      skin_food_01_frost: 'assets/skins/skin_food_01_frost.png',
      skin_food_01_galaxy: 'assets/skins/skin_food_01_galaxy.png',
      skin_food_01_neon: 'assets/skins/skin_food_01_neon.png',
      skin_food_02_dragon: 'assets/skins/skin_food_02_dragon.png',
      skin_food_02_frost: 'assets/skins/skin_food_02_frost.png',
      skin_food_02_galaxy: 'assets/skins/skin_food_02_galaxy.png',
      skin_food_02_neon: 'assets/skins/skin_food_02_neon.png',
      skin_food_03_dragon: 'assets/skins/skin_food_03_dragon.png',
      skin_food_03_frost: 'assets/skins/skin_food_03_frost.png',
      skin_food_03_galaxy: 'assets/skins/skin_food_03_galaxy.png',
      skin_food_03_neon: 'assets/skins/skin_food_03_neon.png',
      skin_food_04_dragon: 'assets/skins/skin_food_04_dragon.png',
      skin_food_04_frost: 'assets/skins/skin_food_04_frost.png',
      skin_food_04_galaxy: 'assets/skins/skin_food_04_galaxy.png',
      skin_food_04_neon: 'assets/skins/skin_food_04_neon.png',
      skin_food_05_dragon: 'assets/skins/skin_food_05_dragon.png',
      skin_food_05_frost: 'assets/skins/skin_food_05_frost.png',
      skin_food_05_galaxy: 'assets/skins/skin_food_05_galaxy.png',
      skin_food_05_neon: 'assets/skins/skin_food_05_neon.png',
      skin_food_06_dragon: 'assets/skins/skin_food_06_dragon.png',
      skin_food_06_frost: 'assets/skins/skin_food_06_frost.png',
      skin_food_06_galaxy: 'assets/skins/skin_food_06_galaxy.png',
      skin_food_06_neon: 'assets/skins/skin_food_06_neon.png',
      skin_food_07_dragon: 'assets/skins/skin_food_07_dragon.png',
      skin_food_07_frost: 'assets/skins/skin_food_07_frost.png',
      skin_food_07_galaxy: 'assets/skins/skin_food_07_galaxy.png',
      skin_food_07_neon: 'assets/skins/skin_food_07_neon.png',
      skin_food_08_dragon: 'assets/skins/skin_food_08_dragon.png',
      skin_food_08_frost: 'assets/skins/skin_food_08_frost.png',
      skin_food_08_galaxy: 'assets/skins/skin_food_08_galaxy.png',
      skin_food_08_neon: 'assets/skins/skin_food_08_neon.png'
    }
  };
  for (var _mBgI = 1; _mBgI <= 80; _mBgI++) {
    var _mBgPad = _mBgI < 10 ? ('0' + _mBgI) : String(_mBgI);
    AssetManifest.bg['bg_lv' + _mBgPad] = 'assets/bg/bg_lv' + _mBgPad + '.jpg';
  }

  var AvailableExternalAssets = {
    "bg:bg_endless_rooftop": "assets/bg/bg_endless_rooftop.jpg",
    "bg:bg_lv01": "assets/bg/bg_lv01.jpg",
    "bg:bg_lv02": "assets/bg/bg_lv02.jpg",
    "bg:bg_lv03": "assets/bg/bg_lv03.jpg",
    "bg:bg_lv04": "assets/bg/bg_lv04.jpg",
    "bg:bg_lv05": "assets/bg/bg_lv05.jpg",
    "bg:bg_lv06": "assets/bg/bg_lv06.jpg",
    "bg:bg_lv07": "assets/bg/bg_lv07.jpg",
    "bg:bg_lv08": "assets/bg/bg_lv08.jpg",
    "bg:bg_lv09": "assets/bg/bg_lv09.jpg",
    "bg:bg_lv10": "assets/bg/bg_lv10.jpg",
    "bg:bg_lv11": "assets/bg/bg_lv11.jpg",
    "bg:bg_lv12": "assets/bg/bg_lv12.jpg",
    "bg:bg_lv13": "assets/bg/bg_lv13.jpg",
    "bg:bg_lv14": "assets/bg/bg_lv14.jpg",
    "bg:bg_lv15": "assets/bg/bg_lv15.jpg",
    "bg:bg_lv16": "assets/bg/bg_lv16.jpg",
    "bg:bg_lv17": "assets/bg/bg_lv17.jpg",
    "bg:bg_lv18": "assets/bg/bg_lv18.jpg",
    "bg:bg_lv19": "assets/bg/bg_lv19.jpg",
    "bg:bg_lv20": "assets/bg/bg_lv20.jpg",
    "bg:bg_lv21": "assets/bg/bg_lv21.jpg",
    "bg:bg_lv22": "assets/bg/bg_lv22.jpg",
    "bg:bg_lv23": "assets/bg/bg_lv23.jpg",
    "bg:bg_lv24": "assets/bg/bg_lv24.jpg",
    "bg:bg_lv25": "assets/bg/bg_lv25.jpg",
    "bg:bg_lv26": "assets/bg/bg_lv26.jpg",
    "bg:bg_lv27": "assets/bg/bg_lv27.jpg",
    "bg:bg_lv28": "assets/bg/bg_lv28.jpg",
    "bg:bg_lv29": "assets/bg/bg_lv29.jpg",
    "bg:bg_lv30": "assets/bg/bg_lv30.jpg",
    "bg:bg_lv31": "assets/bg/bg_lv31.jpg",
    "bg:bg_lv32": "assets/bg/bg_lv32.jpg",
    "bg:bg_lv33": "assets/bg/bg_lv33.jpg",
    "bg:bg_lv34": "assets/bg/bg_lv34.jpg",
    "bg:bg_lv35": "assets/bg/bg_lv35.jpg",
    "bg:bg_lv36": "assets/bg/bg_lv36.jpg",
    "bg:bg_lv37": "assets/bg/bg_lv37.jpg",
    "bg:bg_lv38": "assets/bg/bg_lv38.jpg",
    "bg:bg_lv39": "assets/bg/bg_lv39.jpg",
    "bg:bg_lv40": "assets/bg/bg_lv40.jpg",
    "bg:bg_lv41": "assets/bg/bg_lv41.jpg",
    "bg:bg_lv42": "assets/bg/bg_lv42.jpg",
    "bg:bg_lv43": "assets/bg/bg_lv43.jpg",
    "bg:bg_lv44": "assets/bg/bg_lv44.jpg",
    "bg:bg_lv45": "assets/bg/bg_lv45.jpg",
    "bg:bg_lv46": "assets/bg/bg_lv46.jpg",
    "bg:bg_lv47": "assets/bg/bg_lv47.jpg",
    "bg:bg_lv48": "assets/bg/bg_lv48.jpg",
    "bg:bg_lv49": "assets/bg/bg_lv49.jpg",
    "bg:bg_lv50": "assets/bg/bg_lv50.jpg",
    "bg:bg_lv51": "assets/bg/bg_lv51.jpg",
    "bg:bg_lv52": "assets/bg/bg_lv52.jpg",
    "bg:bg_lv53": "assets/bg/bg_lv53.jpg",
    "bg:bg_lv54": "assets/bg/bg_lv54.jpg",
    "bg:bg_lv55": "assets/bg/bg_lv55.jpg",
    "bg:bg_lv56": "assets/bg/bg_lv56.jpg",
    "bg:bg_lv57": "assets/bg/bg_lv57.jpg",
    "bg:bg_lv58": "assets/bg/bg_lv58.jpg",
    "bg:bg_lv59": "assets/bg/bg_lv59.jpg",
    "bg:bg_lv60": "assets/bg/bg_lv60.jpg",
    "bg:bg_lv61": "assets/bg/bg_lv61.jpg",
    "bg:bg_lv62": "assets/bg/bg_lv62.jpg",
    "bg:bg_lv63": "assets/bg/bg_lv63.jpg",
    "bg:bg_lv64": "assets/bg/bg_lv64.jpg",
    "bg:bg_lv65": "assets/bg/bg_lv65.jpg",
    "bg:bg_lv66": "assets/bg/bg_lv66.jpg",
    "bg:bg_lv67": "assets/bg/bg_lv67.jpg",
    "bg:bg_lv68": "assets/bg/bg_lv68.jpg",
    "bg:bg_lv69": "assets/bg/bg_lv69.jpg",
    "bg:bg_lv70": "assets/bg/bg_lv70.jpg",
    "bg:bg_lv71": "assets/bg/bg_lv71.jpg",
    "bg:bg_lv72": "assets/bg/bg_lv72.jpg",
    "bg:bg_lv73": "assets/bg/bg_lv73.jpg",
    "bg:bg_lv74": "assets/bg/bg_lv74.jpg",
    "bg:bg_lv75": "assets/bg/bg_lv75.jpg",
    "bg:bg_lv76": "assets/bg/bg_lv76.jpg",
    "bg:bg_lv77": "assets/bg/bg_lv77.jpg",
    "bg:bg_lv78": "assets/bg/bg_lv78.jpg",
    "bg:bg_lv79": "assets/bg/bg_lv79.jpg",
    "bg:bg_lv80": "assets/bg/bg_lv80.jpg",
    "bg:bg_subpage_tavern": "assets/bg/bg_subpage_tavern.jpg",
    "bg:home_hotpot_hall": "assets/bg/home_hotpot_hall.jpg",
    "bg:home_kitchen": "assets/bg/home_kitchen.jpg",
    "bg:home_lobby_vip": "assets/bg/home_lobby_vip.jpg",
    "bg:home_night_market": "assets/bg/home_night_market.jpg",
    "bg:home_sakura_izakaya": "assets/bg/home_sakura_izakaya.jpg",
    "bg:home_snow_oden": "assets/bg/home_snow_oden.jpg",
    "foods:food_01": "assets/foods/food_01.png",
    "foodEvolutions:food_01_lv2": "assets/foods/food_01_lv2.png",
    "foodEvolutions:food_01_lv3": "assets/foods/food_01_lv3.png",
    "foodEvolutions:food_01_lv4": "assets/foods/food_01_lv4.png",
    "foodEvolutions:food_01_lv5": "assets/foods/food_01_lv5.png",
    "foods:food_02": "assets/foods/food_02.png",
    "foodEvolutions:food_02_lv2": "assets/foods/food_02_lv2.png",
    "foodEvolutions:food_02_lv3": "assets/foods/food_02_lv3.png",
    "foodEvolutions:food_02_lv4": "assets/foods/food_02_lv4.png",
    "foodEvolutions:food_02_lv5": "assets/foods/food_02_lv5.png",
    "foods:food_03": "assets/foods/food_03.png",
    "foodEvolutions:food_03_lv2": "assets/foods/food_03_lv2.png",
    "foodEvolutions:food_03_lv3": "assets/foods/food_03_lv3.png",
    "foodEvolutions:food_03_lv4": "assets/foods/food_03_lv4.png",
    "foodEvolutions:food_03_lv5": "assets/foods/food_03_lv5.png",
    "foods:food_04": "assets/foods/food_04.png",
    "foodEvolutions:food_04_lv2": "assets/foods/food_04_lv2.png",
    "foodEvolutions:food_04_lv3": "assets/foods/food_04_lv3.png",
    "foodEvolutions:food_04_lv4": "assets/foods/food_04_lv4.png",
    "foodEvolutions:food_04_lv5": "assets/foods/food_04_lv5.png",
    "foods:food_05": "assets/foods/food_05.png",
    "foodEvolutions:food_05_lv2": "assets/foods/food_05_lv2.png",
    "foodEvolutions:food_05_lv3": "assets/foods/food_05_lv3.png",
    "foodEvolutions:food_05_lv4": "assets/foods/food_05_lv4.png",
    "foodEvolutions:food_05_lv5": "assets/foods/food_05_lv5.png",
    "foods:food_06": "assets/foods/food_06.png",
    "foodEvolutions:food_06_lv2": "assets/foods/food_06_lv2.png",
    "foodEvolutions:food_06_lv3": "assets/foods/food_06_lv3.png",
    "foodEvolutions:food_06_lv4": "assets/foods/food_06_lv4.png",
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
    "foods:food_13": "assets/foods/food_13.png",
    "foodEvolutions:food_13_lv3": "assets/foods/food_13_lv3.png",
    "foodEvolutions:food_13_lv5": "assets/foods/food_13_lv5.png",
    "foods:food_14": "assets/foods/food_14.png",
    "foodEvolutions:food_14_lv3": "assets/foods/food_14_lv3.png",
    "foodEvolutions:food_14_lv5": "assets/foods/food_14_lv5.png",
    "foods:food_15": "assets/foods/food_15.png",
    "foodEvolutions:food_15_lv3": "assets/foods/food_15_lv3.png",
    "foodEvolutions:food_15_lv5": "assets/foods/food_15_lv5.png",
    "foods:food_16": "assets/foods/food_16.png",
    "foodEvolutions:food_16_lv3": "assets/foods/food_16_lv3.png",
    "foodEvolutions:food_16_lv5": "assets/foods/food_16_lv5.png",
    "foods:food_17": "assets/foods/food_17.png",
    "foodEvolutions:food_17_lv3": "assets/foods/food_17_lv3.png",
    "foodEvolutions:food_17_lv5": "assets/foods/food_17_lv5.png",
    "foods:food_18": "assets/foods/food_18.png",
    "foodEvolutions:food_18_lv3": "assets/foods/food_18_lv3.png",
    "foodEvolutions:food_18_lv5": "assets/foods/food_18_lv5.png",
    "foods:minion_brazier": "assets/foods/minion_brazier.png",
    "foods:minion_bun": "assets/foods/minion_bun.png",
    "foods:minion_shrimp": "assets/foods/minion_shrimp.png",
    "enemies:ant": "assets/enemies/ant.png",
    "enemies:bat": "assets/enemies/bat.png",
    "enemies:beetle": "assets/enemies/beetle.png",
    "enemies:boss_cat": "assets/enemies/boss_cat.png",
    "enemies:boss_cockroach": "assets/enemies/boss_cockroach.png",
    "enemies:boss_dog": "assets/enemies/boss_dog.png",
    "enemies:boss_fly": "assets/enemies/boss_fly.png",
    "enemies:boss_gourmet_king": "assets/enemies/boss_gourmet_king.png",
    "enemies:boss_octopus": "assets/enemies/boss_octopus.png",
    "enemies:boss_raccoon": "assets/enemies/boss_raccoon.png",
    "enemies:boss_rat": "assets/enemies/boss_rat.png",
    "enemies:boss_seagull": "assets/enemies/boss_seagull.png",
    "enemies:cat": "assets/enemies/cat.png",
    "enemies:centipede": "assets/enemies/centipede.png",
    "enemies:cockroach": "assets/enemies/cockroach.png",
    "enemies:crab_thief": "assets/enemies/crab_thief.png",
    "enemies:crow": "assets/enemies/crow.png",
    "enemies:elite_rat": "assets/enemies/elite_rat.png",
    "enemies:fly": "assets/enemies/fly.png",
    "enemies:frog": "assets/enemies/frog.png",
    "enemies:gecko": "assets/enemies/gecko.png",
    "enemies:hamster_roll": "assets/enemies/hamster_roll.png",
    "enemies:hedgehog": "assets/enemies/hedgehog.png",
    "enemies:mosquito": "assets/enemies/mosquito.png",
    "enemies:moth": "assets/enemies/moth.png",
    "enemies:pigeon": "assets/enemies/pigeon.png",
    "enemies:rat": "assets/enemies/rat.png",
    "enemies:seagull": "assets/enemies/seagull.png",
    "enemies:slime_oil": "assets/enemies/slime_oil.png",
    "enemies:snail": "assets/enemies/snail.png",
    "enemies:spider": "assets/enemies/spider.png",
    "enemies:squirrel": "assets/enemies/squirrel.png",
    "enemies:stray_dog": "assets/enemies/stray_dog.png",
    "enemies:weasel": "assets/enemies/weasel.png",
    "ui:badge_role_crispy": "assets/ui/badge_role_crispy.png",
    "ui:badge_role_flavor": "assets/ui/badge_role_flavor.png",
    "ui:badge_role_staple": "assets/ui/badge_role_staple.png",
    "ui:badge_role_wok": "assets/ui/badge_role_wok.png",
    "ui:bowl_base": "assets/ui/bowl_base.png",
    "ui:chef_girl": "assets/ui/chef_girl.png",
    "ui:chef_girl_cheer": "assets/ui/chef_girl_cheer.png",
    "ui:chef_girl_happy": "assets/ui/chef_girl_happy.png",
    "ui:chef_girl_shock": "assets/ui/chef_girl_shock.png",
    "ui:chef_spatula": "assets/ui/chef_spatula.png",
    "ui:greedy_cat": "assets/ui/greedy_cat.png",
    "ui:home_banner_ribbon": "assets/ui/home_banner_ribbon.png",
    "ui:home_btn_play": "assets/ui/home_btn_play.png",
    "ui:home_dock_bar": "assets/ui/home_dock_bar.png",
    "ui:home_stage_podium": "assets/ui/home_stage_podium.png",
    "ui:icon_adfree_ticket": "assets/ui/icon_adfree_ticket.png",
    "ui:icon_boss_crown": "assets/ui/icon_boss_crown.png",
    "ui:icon_cat_crit": "assets/ui/icon_cat_crit.png",
    "ui:icon_cat_econ": "assets/ui/icon_cat_econ.png",
    "ui:icon_cat_frost": "assets/ui/icon_cat_frost.png",
    "ui:icon_cat_spicy": "assets/ui/icon_cat_spicy.png",
    "ui:icon_dps_crown": "assets/ui/icon_dps_crown.png",
    "ui:icon_enemy_head": "assets/ui/icon_enemy_head.png",
    "ui:icon_home_theme": "assets/ui/icon_home_theme.png",
    "ui:icon_music_jukebox": "assets/ui/icon_music_jukebox.png",
    "ui:icon_nav_achieve": "assets/ui/icon_nav_achieve.png",
    "ui:icon_nav_checkin": "assets/ui/icon_nav_checkin.png",
    "ui:icon_nav_codex": "assets/ui/icon_nav_codex.png",
    "ui:icon_nav_daily": "assets/ui/icon_nav_daily.png",
    "ui:icon_nav_gacha": "assets/ui/icon_nav_gacha.png",
    "ui:icon_nav_guide": "assets/ui/icon_nav_guide.png",
    "ui:icon_nav_kitchen": "assets/ui/icon_nav_kitchen.png",
    "ui:icon_nav_shop": "assets/ui/icon_nav_shop.png",
    "ui:icon_pack_pass": "assets/ui/icon_pack_pass.png",
    "ui:icon_pack_starter": "assets/ui/icon_pack_starter.png",
    "ui:icon_reward_coins_l": "assets/ui/icon_reward_coins_l.png",
    "ui:icon_reward_coins_s": "assets/ui/icon_reward_coins_s.png",
    "ui:icon_reward_ingredients": "assets/ui/icon_reward_ingredients.png",
    "ui:icon_reward_shards": "assets/ui/icon_reward_shards.png",
    "ui:icon_reward_skin_burger": "assets/ui/icon_reward_skin_burger.png",
    "ui:icon_reward_ticket": "assets/ui/icon_reward_ticket.png",
    "ui:icon_reward_title_badge": "assets/ui/icon_reward_title_badge.png",
    "ui:icon_talent_atk": "assets/ui/icon_talent_atk.png",
    "ui:icon_talent_gold": "assets/ui/icon_talent_gold.png",
    "ui:icon_talent_slot": "assets/ui/icon_talent_slot.png",
    "ui:icon_tip_bulb": "assets/ui/icon_tip_bulb.png",
    "ui:icon_top_coin": "assets/ui/icon_top_coin.png",
    "ui:icon_top_gem": "assets/ui/icon_top_gem.png",
    "ui:icon_top_meat": "assets/ui/icon_top_meat.png",
    "ui:icon_top_star": "assets/ui/icon_top_star.png",
    "ui:icon_wave_flag": "assets/ui/icon_wave_flag.png",
    "ui:icon_wokhei": "assets/ui/icon_wokhei.png",
    "ui:logo_title": "assets/ui/logo_title.png",
    "ui:star_chest": "assets/ui/star_chest.png",
    "ui:supply_box": "assets/ui/supply_box.png",
    "ui:ui_3d_turntable": "assets/ui/ui_3d_turntable.png",
    "ui:ui_bgm_bar_frame": "assets/ui/ui_bgm_bar_frame.png",
    "ui:ui_boss_alert_frame": "assets/ui/ui_boss_alert_frame.png",
    "ui:ui_bounty_wanted_card": "assets/ui/ui_bounty_wanted_card.png",
    "ui:ui_btn_arrow_left": "assets/ui/ui_btn_arrow_left.png",
    "ui:ui_btn_arrow_right": "assets/ui/ui_btn_arrow_right.png",
    "ui:ui_btn_azure": "assets/ui/ui_btn_azure.png",
    "ui:ui_btn_crimson": "assets/ui/ui_btn_crimson.png",
    "ui:ui_btn_gold": "assets/ui/ui_btn_gold.png",
    "ui:ui_btn_jade": "assets/ui/ui_btn_jade.png",
    "ui:ui_btn_wood_pill": "assets/ui/ui_btn_wood_pill.png",
    "ui:ui_btn_wood_sq": "assets/ui/ui_btn_wood_sq.png",
    "ui:ui_card_common_wood": "assets/ui/ui_card_common_wood.png",
    "ui:ui_card_elem_crit": "assets/ui/ui_card_elem_crit.png",
    "ui:ui_card_elem_economy": "assets/ui/ui_card_elem_economy.png",
    "ui:ui_card_elem_freeze": "assets/ui/ui_card_elem_freeze.png",
    "ui:ui_card_elem_general": "assets/ui/ui_card_elem_general.png",
    "ui:ui_card_elem_spicy": "assets/ui/ui_card_elem_spicy.png",
    "ui:ui_card_epic_wood": "assets/ui/ui_card_epic_wood.png",
    "ui:ui_card_legend_wood": "assets/ui/ui_card_legend_wood.png",
    "ui:ui_card_legendary_frame": "assets/ui/ui_card_legendary_frame.png",
    "ui:ui_card_level_boss": "assets/ui/ui_card_level_boss.png",
    "ui:ui_card_level_lock": "assets/ui/ui_card_level_lock.png",
    "ui:ui_card_level_open": "assets/ui/ui_card_level_open.png",
    "ui:ui_ch_preview_1": "assets/ui/ui_ch_preview_1.png",
    "ui:ui_ch_preview_2": "assets/ui/ui_ch_preview_2.png",
    "ui:ui_ch_preview_3": "assets/ui/ui_ch_preview_3.png",
    "ui:ui_ch_preview_4": "assets/ui/ui_ch_preview_4.png",
    "ui:ui_ch_preview_5": "assets/ui/ui_ch_preview_5.png",
    "ui:ui_ch_preview_6": "assets/ui/ui_ch_preview_6.png",
    "ui:ui_ch_preview_7": "assets/ui/ui_ch_preview_7.png",
    "ui:ui_ch_preview_8": "assets/ui/ui_ch_preview_8.png",
    "ui:ui_chest_bronze": "assets/ui/ui_chest_bronze.png",
    "ui:ui_chest_gold": "assets/ui/ui_chest_gold.png",
    "ui:ui_chest_silver": "assets/ui/ui_chest_silver.png",
    "ui:ui_daily_menu_board": "assets/ui/ui_daily_menu_board.png",
    "ui:ui_decor_curtain": "assets/ui/ui_decor_curtain.png",
    "ui:ui_decor_lamp": "assets/ui/ui_decor_lamp.png",
    "ui:ui_decor_magnet": "assets/ui/ui_decor_magnet.png",
    "ui:ui_decor_wall": "assets/ui/ui_decor_wall.png",
    "ui:ui_dps_badge_frame": "assets/ui/ui_dps_badge_frame.png",
    "ui:ui_dps_level_tag": "assets/ui/ui_dps_level_tag.png",
    "ui:ui_dps_podium": "assets/ui/ui_dps_podium.png",
    "ui:ui_gacha_capsule_gold": "assets/ui/ui_gacha_capsule_gold.png",
    "ui:ui_gacha_capsule_purple": "assets/ui/ui_gacha_capsule_purple.png",
    "ui:ui_gacha_machine": "assets/ui/ui_gacha_machine.png",
    "ui:ui_guide_header": "assets/ui/ui_guide_header.png",
    "ui:ui_header_wood": "assets/ui/ui_header_wood.png",
    "ui:ui_mascot_cushion": "assets/ui/ui_mascot_cushion.png",
    "ui:ui_name_plaque": "assets/ui/ui_name_plaque.png",
    "ui:ui_panel_scroll": "assets/ui/ui_panel_scroll.png",
    "ui:ui_praise_ribbon": "assets/ui/ui_praise_ribbon.png",
    "ui:ui_rank_bronze": "assets/ui/ui_rank_bronze.png",
    "ui:ui_rank_gold": "assets/ui/ui_rank_gold.png",
    "ui:ui_rank_silver": "assets/ui/ui_rank_silver.png",
    "ui:ui_reward_slot_gold": "assets/ui/ui_reward_slot_gold.png",
    "ui:ui_reward_slot_normal": "assets/ui/ui_reward_slot_normal.png",
    "ui:ui_stamp_defeat": "assets/ui/ui_stamp_defeat.png",
    "ui:ui_stamp_victory": "assets/ui/ui_stamp_victory.png",
    "ui:ui_tutorial_hand": "assets/ui/ui_tutorial_hand.png",
    "ui:ui_wardrobe_stage": "assets/ui/ui_wardrobe_stage.png",
    "ui:wave_bar_frame": "assets/ui/wave_bar_frame.png",
    "ui:wood_shelf": "assets/ui/wood_shelf.jpg",
    "props:prop_barrel": "assets/props/prop_barrel.png",
    "props:prop_bbq_grill": "assets/props/prop_bbq_grill.png",
    "props:prop_beer_crate": "assets/props/prop_beer_crate.png",
    "props:prop_bowl": "assets/props/prop_bowl.png",
    "props:prop_breakable_egg": "assets/props/prop_breakable_egg.png",
    "props:prop_cake_box": "assets/props/prop_cake_box.png",
    "props:prop_cheese_block": "assets/props/prop_cheese_block.png",
    "props:prop_cutting_board": "assets/props/prop_cutting_board.png",
    "props:prop_egg": "assets/props/prop_egg.png",
    "props:prop_end_arch": "assets/props/prop_end_arch.png",
    "props:prop_hotpot_cauldron": "assets/props/prop_hotpot_cauldron.png",
    "props:prop_ice_cooler": "assets/props/prop_ice_cooler.png",
    "props:prop_lantern_post": "assets/props/prop_lantern_post.png",
    "props:prop_locker": "assets/props/prop_locker.png",
    "props:prop_milk": "assets/props/prop_milk.png",
    "props:prop_pot": "assets/props/prop_pot.png",
    "props:prop_ramen_pot": "assets/props/prop_ramen_pot.png",
    "props:prop_snack_dome": "assets/props/prop_snack_dome.png",
    "props:prop_soda_pack": "assets/props/prop_soda_pack.png",
    "props:prop_soy_jug": "assets/props/prop_soy_jug.png",
    "props:prop_spice_rack": "assets/props/prop_spice_rack.png",
    "props:road_end_tray": "assets/props/road_end_tray.png",
    "props:road_start_gate": "assets/props/road_start_gate.png",
    "props:road_tex_fridge": "assets/props/road_tex_fridge.png",
    "props:road_tex_izakaya": "assets/props/road_tex_izakaya.png",
    "props:road_tex_market": "assets/props/road_tex_market.png",
    "props:road_tex_stove": "assets/props/road_tex_stove.png",
    "props:slot_buff_aspd": "assets/props/slot_buff_aspd.png",
    "props:slot_buff_atk": "assets/props/slot_buff_atk.png",
    "props:slot_buff_crit": "assets/props/slot_buff_crit.png",
    "props:slot_buff_range": "assets/props/slot_buff_range.png",
    "props:slot_ice_lock": "assets/props/slot_ice_lock.png",
    "props:slot_pad_locked": "assets/props/slot_pad_locked.png",
    "props:slot_pad_normal": "assets/props/slot_pad_normal.png",
    "props:tile_conveyor": "assets/props/tile_conveyor.png",
    "props:tile_frost_pad": "assets/props/tile_frost_pad.png",
    "props:tile_oil_slick": "assets/props/tile_oil_slick.png",
    "props:tile_spice_pad": "assets/props/tile_spice_pad.png",
    "props:tile_teleport_a": "assets/props/tile_teleport_a.png",
    "props:tile_teleport_b": "assets/props/tile_teleport_b.png",
    "snacks:snack_baozi": "assets/snacks/snack_baozi.png",
    "snacks:snack_burger": "assets/snacks/snack_burger.png",
    "snacks:snack_crayfish": "assets/snacks/snack_crayfish.png",
    "snacks:snack_fries": "assets/snacks/snack_fries.png",
    "snacks:snack_hotpot": "assets/snacks/snack_hotpot.png",
    "snacks:snack_milktea": "assets/snacks/snack_milktea.png",
    "snacks:snack_onigiri": "assets/snacks/snack_onigiri.png",
    "snacks:snack_ramen": "assets/snacks/snack_ramen.png",
    "snacks:snack_skewer": "assets/snacks/snack_skewer.png",
    "vfx:proj_boba_pearl": "assets/vfx/proj_boba_pearl.png",
    "vfx:proj_claw_snap": "assets/vfx/proj_claw_snap.png",
    "vfx:proj_dumpling_twin": "assets/vfx/proj_dumpling_twin.png",
    "vfx:proj_durian_bomb": "assets/vfx/proj_durian_bomb.png",
    "vfx:proj_flame_wave": "assets/vfx/proj_flame_wave.png",
    "vfx:proj_fry_arrow": "assets/vfx/proj_fry_arrow.png",
    "vfx:proj_ice_nova": "assets/vfx/proj_ice_nova.png",
    "vfx:proj_ice_shard": "assets/vfx/proj_ice_shard.png",
    "vfx:proj_noodle_boom": "assets/vfx/proj_noodle_boom.png",
    "vfx:proj_noodle_whip": "assets/vfx/proj_noodle_whip.png",
    "vfx:proj_oyster_beam": "assets/vfx/proj_oyster_beam.png",
    "vfx:proj_pizza_disc": "assets/vfx/proj_pizza_disc.png",
    "vfx:proj_punch_wave": "assets/vfx/proj_punch_wave.png",
    "vfx:proj_skewer_flame": "assets/vfx/proj_skewer_flame.png",
    "vfx:proj_sushi_slash": "assets/vfx/proj_sushi_slash.png",
    "vfx:proj_tofu_cloud": "assets/vfx/proj_tofu_cloud.png",
    "vfx:vfx_boss_aura": "assets/vfx/vfx_boss_aura.png",
    "vfx:vfx_chest_open_glow": "assets/vfx/vfx_chest_open_glow.png",
    "vfx:vfx_coin_glow": "assets/vfx/vfx_coin_glow.png",
    "vfx:vfx_coin_shower": "assets/vfx/vfx_coin_shower.png",
    "vfx:vfx_crit_burst": "assets/vfx/vfx_crit_burst.png",
    "vfx:vfx_debris_shards": "assets/vfx/vfx_debris_shards.png",
    "vfx:vfx_enemy_bite": "assets/vfx/vfx_enemy_bite.png",
    "vfx:vfx_enemy_ink": "assets/vfx/vfx_enemy_ink.png",
    "vfx:vfx_enemy_shockwave": "assets/vfx/vfx_enemy_shockwave.png",
    "vfx:vfx_enemy_web": "assets/vfx/vfx_enemy_web.png",
    "vfx:vfx_fire_trail": "assets/vfx/vfx_fire_trail.png",
    "vfx:vfx_fly_feather": "assets/vfx/vfx_fly_feather.png",
    "vfx:vfx_heal_heart": "assets/vfx/vfx_heal_heart.png",
    "vfx:vfx_hit_element": "assets/vfx/vfx_hit_element.png",
    "vfx:vfx_hit_shield": "assets/vfx/vfx_hit_shield.png",
    "vfx:vfx_hit_spark": "assets/vfx/vfx_hit_spark.png",
    "vfx:vfx_ko_flash": "assets/vfx/vfx_ko_flash.png",
    "vfx:vfx_lightning_arc": "assets/vfx/vfx_lightning_arc.png",
    "vfx:vfx_merge_ring": "assets/vfx/vfx_merge_ring.png",
    "vfx:vfx_poison_bubble": "assets/vfx/vfx_poison_bubble.png",
    "vfx:vfx_punch_wind": "assets/vfx/vfx_punch_wind.png",
    "vfx:vfx_shop_burst": "assets/vfx/vfx_shop_burst.png",
    "vfx:vfx_skin_aura_dragon": "assets/vfx/vfx_skin_aura_dragon.png",
    "vfx:vfx_skin_aura_frost": "assets/vfx/vfx_skin_aura_frost.png",
    "vfx:vfx_skin_aura_galaxy": "assets/vfx/vfx_skin_aura_galaxy.png",
    "vfx:vfx_skin_aura_neon": "assets/vfx/vfx_skin_aura_neon.png",
    "vfx:vfx_slime_trail": "assets/vfx/vfx_slime_trail.png",
    "vfx:vfx_spatula_slam": "assets/vfx/vfx_spatula_slam.png",
    "vfx:vfx_status_dizzy": "assets/vfx/vfx_status_dizzy.png",
    "vfx:vfx_steal_sweat": "assets/vfx/vfx_steal_sweat.png",
    "vfx:vfx_synergy_link": "assets/vfx/vfx_synergy_link.png",
    "vfx:vfx_upgrade_arrow": "assets/vfx/vfx_upgrade_arrow.png",
    "vfx:vfx_walk_dust": "assets/vfx/vfx_walk_dust.png",
    "vfx:vfx_wokhei_aura": "assets/vfx/vfx_wokhei_aura.png",
    "skins:acc_food_dragon": "assets/skins/acc_food_dragon.png",
    "skins:acc_food_frost": "assets/skins/acc_food_frost.png",
    "skins:acc_food_galaxy": "assets/skins/acc_food_galaxy.png",
    "skins:acc_food_neon": "assets/skins/acc_food_neon.png",
    "skins:hat_mecha": "assets/skins/hat_mecha.png",
    "skins:hat_ninja": "assets/skins/hat_ninja.png",
    "skins:hat_pirate": "assets/skins/hat_pirate.png",
    "skins:hat_wealth": "assets/skins/hat_wealth.png",
    "skins:skin_enemy_rat_mecha": "assets/skins/skin_enemy_rat_mecha.png",
    "skins:skin_enemy_rat_ninja": "assets/skins/skin_enemy_rat_ninja.png",
    "skins:skin_enemy_rat_pirate": "assets/skins/skin_enemy_rat_pirate.png",
    "skins:skin_enemy_rat_wealth": "assets/skins/skin_enemy_rat_wealth.png",
    "skins:skin_food_01_dragon": "assets/skins/skin_food_01_dragon.png",
    "skins:skin_food_01_frost": "assets/skins/skin_food_01_frost.png",
    "skins:skin_food_01_galaxy": "assets/skins/skin_food_01_galaxy.png",
    "skins:skin_food_01_neon": "assets/skins/skin_food_01_neon.png",
    "skins:skin_food_02_dragon": "assets/skins/skin_food_02_dragon.png",
    "skins:skin_food_02_frost": "assets/skins/skin_food_02_frost.png",
    "skins:skin_food_02_galaxy": "assets/skins/skin_food_02_galaxy.png",
    "skins:skin_food_02_neon": "assets/skins/skin_food_02_neon.png",
    "skins:skin_food_03_dragon": "assets/skins/skin_food_03_dragon.png",
    "skins:skin_food_03_frost": "assets/skins/skin_food_03_frost.png",
    "skins:skin_food_03_galaxy": "assets/skins/skin_food_03_galaxy.png",
    "skins:skin_food_03_neon": "assets/skins/skin_food_03_neon.png",
    "skins:skin_food_04_dragon": "assets/skins/skin_food_04_dragon.png",
    "skins:skin_food_04_frost": "assets/skins/skin_food_04_frost.png",
    "skins:skin_food_04_galaxy": "assets/skins/skin_food_04_galaxy.png",
    "skins:skin_food_04_neon": "assets/skins/skin_food_04_neon.png",
    "skins:skin_food_05_dragon": "assets/skins/skin_food_05_dragon.png",
    "skins:skin_food_05_frost": "assets/skins/skin_food_05_frost.png",
    "skins:skin_food_05_galaxy": "assets/skins/skin_food_05_galaxy.png",
    "skins:skin_food_05_neon": "assets/skins/skin_food_05_neon.png",
    "skins:skin_food_06_dragon": "assets/skins/skin_food_06_dragon.png",
    "skins:skin_food_06_frost": "assets/skins/skin_food_06_frost.png",
    "skins:skin_food_06_galaxy": "assets/skins/skin_food_06_galaxy.png",
    "skins:skin_food_06_neon": "assets/skins/skin_food_06_neon.png",
    "skins:skin_food_07_dragon": "assets/skins/skin_food_07_dragon.png",
    "skins:skin_food_07_frost": "assets/skins/skin_food_07_frost.png",
    "skins:skin_food_07_galaxy": "assets/skins/skin_food_07_galaxy.png",
    "skins:skin_food_07_neon": "assets/skins/skin_food_07_neon.png",
    "skins:skin_food_08_dragon": "assets/skins/skin_food_08_dragon.png",
    "skins:skin_food_08_frost": "assets/skins/skin_food_08_frost.png",
    "skins:skin_food_08_galaxy": "assets/skins/skin_food_08_galaxy.png",
    "skins:skin_food_08_neon": "assets/skins/skin_food_08_neon.png"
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
        { row: 5, col: 1 },
        { row: 6, col: 1 },
        { row: 6, col: 2 },
        { row: 6, col: 3 }
      ],
      obstacles: [
        { type: 'milk', row: 0, col: 5, x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 72, h: 72 },
        { type: 'milk', row: 1, col: 0, x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 1, col: 5, x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 2, col: 0, x: gridPt(2, 0).x, y: gridPt(2, 0).y, w: 72, h: 72 },
        { type: 'milk', row: 2, col: 5, x: gridPt(2, 5).x, y: gridPt(2, 5).y, w: 72, h: 72 },
        { type: 'milk', row: 3, col: 0, x: gridPt(3, 0).x, y: gridPt(3, 0).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 3, col: 5, x: gridPt(3, 5).x, y: gridPt(3, 5).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 4, col: 0, x: gridPt(4, 0).x, y: gridPt(4, 0).y, w: 72, h: 72 },
        { type: 'milk', row: 4, col: 5, x: gridPt(4, 5).x, y: gridPt(4, 5).y, w: 72, h: 72 },
        { type: 'milk', row: 5, col: 0, x: gridPt(5, 0).x, y: gridPt(5, 0).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 5, col: 5, x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 72, h: 72 },
        { type: 'egg_tray', row: 6, col: 0, x: gridPt(6, 0).x, y: gridPt(6, 0).y, w: 72, h: 72 },
        { type: 'milk', row: 6, col: 5, x: gridPt(6, 5).x, y: gridPt(6, 5).y, w: 72, h: 72 }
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
        { type: 'pot', x: (gridPt(0, 2).x + gridPt(0, 3).x) * 0.5, y: gridPt(0, 2).y, w: 112, h: 86 },
        { type: 'bowl', x: gridPt(5, 0).x, y: gridPt(5, 0).y, w: 74, h: 66 },
        { type: 'bowl', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 74, h: 66 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 0, col: 1, buffType: 'atk', x: gridPt(0, 1).x, y: gridPt(0, 1).y, w: 72, h: 72 }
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
        { row: 5, col: 0 },
        { row: 6, col: 4 },
        { row: 2, col: 0 },
        { row: 3, col: 0 },
        { row: 2, col: 5 },
        { row: 3, col: 5 },
        { row: 5, col: 4 },
        { row: 6, col: 2 }
      ],
      obstacles: [
        { type: 'bowl', x: gridPt(0, 0).x, y: gridPt(0, 0).y, w: 74, h: 66 },
        { type: 'bowl', x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 74, h: 66 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 1, col: 0, buffType: 'atk', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 72, h: 72 }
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
        minX: gridPt(2, 2).x - 36,
        maxX: gridPt(2, 3).x + 36,
        minY: gridPt(2, 2).y - 42,
        maxY: gridPt(2, 2).y + 42,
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
        { type: 'locker_post', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 74, h: 74 },
        { type: 'locker_post', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 74, h: 74 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 4, col: 0, buffType: 'aspd', x: gridPt(4, 0).x, y: gridPt(4, 0).y, w: 72, h: 72 }
      ]
    },
    5: {
      name: '食堂双岔交叉路',
      pathStyle: 'izakaya',
      pathSpeedScale: 1.0,
      pathCells: collectPathCells(CH5_LANES),
      lanes: [buildLane(CH5_LANES[0]), buildLane(CH5_LANES[1])],
      slots: [
        { row: 4, col: 2 },
        { row: 4, col: 3 },
        { row: 5, col: 3 },
        { row: 1, col: 4, buffType: 'aspd' },
        { row: 2, col: 4 },
        { row: 2, col: 5 },
        { row: 1, col: 1 },
        { row: 2, col: 1, buffType: 'atk' },
        { row: 6, col: 3 },
        { row: 5, col: 2 },
        { row: 3, col: 5 },
        { row: 4, col: 5 }
      ],
      obstacles: [
        { type: 'barrel', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 74, h: 74 },
        { type: 'barrel', x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 74, h: 74 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 6, col: 2, buffType: 'atk', x: gridPt(6, 2).x, y: gridPt(6, 2).y, w: 72, h: 72 }
      ]
    },
    6: {
      name: '烧烤摊炭火双弯',
      pathStyle: 'stove',
      pathSpeedScale: 1.08,
      pathCells: collectPathCells(CH1_LANES),
      lanes: [buildLane(CH1_LANES[0])],
      slots: [
        { row: 1, col: 1 }, { row: 1, col: 2, buffType: 'crit' }, { row: 1, col: 3 },
        { row: 3, col: 2 }, { row: 3, col: 3, buffType: 'atk' }, { row: 3, col: 4, buffType: 'range' },
        { row: 5, col: 3 }, { row: 5, col: 2 },
        { row: 0, col: 5 }, { row: 1, col: 5 }, { row: 2, col: 0 }, { row: 3, col: 0 }
      ],
      obstacles: [
        { type: 'bbq_grill', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 74, h: 74 },
        { type: 'beer_crate', x: gridPt(5, 1).x, y: gridPt(5, 1).y, w: 74, h: 74 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 4, col: 0, buffType: 'atk', x: gridPt(4, 0).x, y: gridPt(4, 0).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_spice_pad', x: gridPt(2, 2).x, y: gridPt(2, 2).y, w: 72, h: 64 },
        { type: 'tile_oil_slick', x: gridPt(4, 3).x, y: gridPt(4, 3).y, w: 72, h: 64 }
      ]
    },
    7: {
      name: '霓虹夜市传送阵',
      pathStyle: 'locker',
      pathSpeedScale: 1.15,
      pathCells: collectPathCells(CH3_LANES),
      lanes: [buildLane(CH3_LANES[0])],
      slots: [
        { row: 2, col: 2, buffType: 'crit' }, { row: 2, col: 3, buffType: 'aspd' },
        { row: 3, col: 3 }, { row: 3, col: 2, buffType: 'range' },
        { row: 5, col: 0 }, { row: 6, col: 4 },
        { row: 2, col: 0 }, { row: 3, col: 0 },
        { row: 2, col: 5 }, { row: 3, col: 5 }, { row: 5, col: 4 }, { row: 6, col: 2 }
      ],
      obstacles: [
        { type: 'ice_cooler', x: gridPt(0, 0).x, y: gridPt(0, 0).y, w: 74, h: 74 },
        { type: 'lantern_post', x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 74, h: 74 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 1, col: 0, buffType: 'crit', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_teleport_a', x: gridPt(1, 4).x, y: gridPt(1, 4).y, w: 70, h: 64 },
        { type: 'tile_teleport_b', x: gridPt(4, 1).x, y: gridPt(4, 1).y, w: 70, h: 64 },
        { type: 'tile_conveyor', x: gridPt(4, 3).x, y: gridPt(4, 3).y, w: 72, h: 64 }
      ]
    },
    8: {
      name: '御膳火锅宫殿双道',
      pathStyle: 'izakaya',
      pathSpeedScale: 1.0,
      pathCells: collectPathCells(CH5_LANES),
      lanes: [buildLane(CH5_LANES[0]), buildLane(CH5_LANES[1])],
      slots: [
        { row: 6, col: 5 }, { row: 2, col: 1, buffType: 'atk' }, { row: 3, col: 5 },
        { row: 6, col: 3, buffType: 'crit' }, { row: 2, col: 4 }, { row: 2, col: 5 },
        { row: 4, col: 2, buffType: 'range' }, { row: 4, col: 3, buffType: 'aspd' },
        { row: 5, col: 3 }, { row: 5, col: 2 }, { row: 4, col: 0 }, { row: 4, col: 5 }
      ],
      obstacles: [
        { type: 'hotpot_cauldron', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 74, h: 74 },
        { type: 'spice_rack', x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 74, h: 74 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 6, col: 2, buffType: 'atk', x: gridPt(6, 2).x, y: gridPt(6, 2).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_spice_pad', x: gridPt(3, 1).x, y: gridPt(3, 1).y, w: 72, h: 64 },
        { type: 'tile_frost_pad', x: gridPt(3, 4).x, y: gridPt(3, 4).y, w: 72, h: 64 }
      ]
    }
  };

  var MIRROR_S_LANES = [
    [[0,5],[0,4],[0,3],[0,2],[0,1],[1,1],[2,1],[2,2],[2,3],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[5,1],[6,1]]
  ];
  var Z_SHARP_LANES = [
    [[0,2],[1,2],[1,1],[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[4,5],[5,5],[5,4],[5,3],[5,2],[6,2]]
  ];

  var VARIANT_TEMPLATES = {
    s_curve: {
      name: 'S型冰箱蛇形弯道',
      lanesCoords: CH1_LANES,
      slots: [
        { row: 1, col: 1 }, { row: 1, col: 2, buffType: 'aspd' }, { row: 1, col: 3 },
        { row: 3, col: 2 }, { row: 3, col: 3, buffType: 'atk' }, { row: 3, col: 4 },
        { row: 5, col: 3 }, { row: 5, col: 2 },
        { row: 5, col: 1 }, { row: 6, col: 1 }, { row: 6, col: 2 }, { row: 6, col: 3 }
      ],
      obstacles: [
        { type: 'milk', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 72, h: 72 }
      ],
      specialTiles: []
    },
    mirror_s: {
      name: '镜像倒S双拐冰砖道',
      lanesCoords: MIRROR_S_LANES,
      slots: [
        { row: 1, col: 2 }, { row: 1, col: 3, buffType: 'aspd' }, { row: 1, col: 4 },
        { row: 3, col: 1 }, { row: 3, col: 2, buffType: 'atk' }, { row: 3, col: 3 },
        { row: 5, col: 2 }, { row: 5, col: 3 },
        { row: 5, col: 4 }, { row: 6, col: 2 }, { row: 6, col: 3 }, { row: 6, col: 4 }
      ],
      obstacles: [
        { type: 'cheese_block', x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 72, h: 72 },
        { type: 'soda_pack', x: gridPt(2, 5).x, y: gridPt(2, 5).y, w: 72, h: 72 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 4, col: 5, buffType: 'atk', x: gridPt(4, 5).x, y: gridPt(4, 5).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_frost_pad', x: gridPt(2, 3).x, y: gridPt(2, 3).y, w: 72, h: 64 },
        { type: 'tile_frost_pad', x: gridPt(4, 2).x, y: gridPt(4, 2).y, w: 72, h: 64 }
      ]
    },
    ring_island: {
      name: '中央环岛甜品阵',
      lanesCoords: CH3_LANES,
      slots: [
        { row: 2, col: 2, buffType: 'atk' }, { row: 2, col: 3, buffType: 'aspd' },
        { row: 3, col: 3, buffType: 'crit' }, { row: 3, col: 2, buffType: 'range' },
        { row: 5, col: 0 }, { row: 6, col: 4 },
        { row: 2, col: 0 }, { row: 3, col: 0 },
        { row: 2, col: 5 }, { row: 3, col: 5 }, { row: 5, col: 4 }, { row: 6, col: 2 }
      ],
      obstacles: [
        { type: 'cheese_block', x: gridPt(0, 0).x, y: gridPt(0, 0).y, w: 72, h: 72 },
        { type: 'soda_pack', x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 72, h: 72 },
        { type: 'cake_box', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 72, h: 72 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 1, col: 0, buffType: 'atk', x: gridPt(1, 0).x, y: gridPt(1, 0).y, w: 72, h: 72 }
      ],
      specialTiles: []
    },
    z_sharp: {
      name: 'Z字急弯辣火阵',
      lanesCoords: Z_SHARP_LANES,
      slots: [
        { row: 2, col: 1 }, { row: 2, col: 2, buffType: 'atk' }, { row: 2, col: 3, buffType: 'crit' },
        { row: 2, col: 4, buffType: 'aspd' }, { row: 4, col: 1 }, { row: 4, col: 2, buffType: 'range' },
        { row: 4, col: 3 }, { row: 4, col: 4 },
        { row: 0, col: 4 }, { row: 1, col: 4 }, { row: 1, col: 5 }, { row: 5, col: 1 }
      ],
      obstacles: [
        { type: 'cake_box', x: gridPt(0, 0).x, y: gridPt(0, 0).y, w: 72, h: 72 },
        { type: 'milk', x: gridPt(4, 0).x, y: gridPt(4, 0).y, w: 72, h: 72 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 0, col: 5, buffType: 'aspd', x: gridPt(0, 5).x, y: gridPt(0, 5).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_spice_pad', x: gridPt(3, 2).x, y: gridPt(3, 2).y, w: 72, h: 64 },
        { type: 'tile_spice_pad', x: gridPt(5, 4).x, y: gridPt(5, 4).y, w: 72, h: 64 }
      ]
    },
    dual_merge: {
      name: '双路备菜汇合阵',
      lanesCoords: CH2_LANES,
      slots: [
        { row: 2, col: 1 }, { row: 2, col: 2, buffType: 'atk' }, { row: 2, col: 3, buffType: 'aspd' },
        { row: 2, col: 4, buffType: 'crit' }, { row: 1, col: 1 }, { row: 1, col: 4 },
        { row: 4, col: 1, buffType: 'range' }, { row: 4, col: 4 },
        { row: 5, col: 1 }, { row: 5, col: 4 }, { row: 1, col: 2 }, { row: 1, col: 3 }
      ],
      obstacles: [
        { type: 'cutting_board', x: (gridPt(0, 2).x + gridPt(0, 3).x) * 0.5, y: gridPt(0, 2).y, w: 110, h: 82 },
        { type: 'soy_jug', x: gridPt(5, 0).x, y: gridPt(5, 0).y, w: 72, h: 72 },
        { type: 'ramen_pot', x: gridPt(5, 5).x, y: gridPt(5, 5).y, w: 72, h: 72 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 0, col: 1, buffType: 'atk', x: gridPt(0, 1).x, y: gridPt(0, 1).y, w: 72, h: 72 }
      ],
      specialTiles: []
    },
    conveyor_warp: {
      name: '传送带奇袭阵',
      lanesCoords: MIRROR_S_LANES,
      slots: [
        { row: 1, col: 2 }, { row: 1, col: 3, buffType: 'crit' }, { row: 1, col: 4 },
        { row: 3, col: 1 }, { row: 3, col: 2, buffType: 'atk' }, { row: 3, col: 3, buffType: 'range' },
        { row: 5, col: 2 }, { row: 5, col: 3 },
        { row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 5 }, { row: 3, col: 5 }
      ],
      obstacles: [
        { type: 'ice_cooler', x: gridPt(1, 5).x, y: gridPt(1, 5).y, w: 72, h: 72 },
        { type: 'beer_crate', x: gridPt(5, 4).x, y: gridPt(5, 4).y, w: 72, h: 72 },
        { type: 'breakable_egg', breakable: true, hp: 120, maxHp: 120, bountyGold: 80, row: 4, col: 5, buffType: 'crit', x: gridPt(4, 5).x, y: gridPt(4, 5).y, w: 72, h: 72 }
      ],
      specialTiles: [
        { type: 'tile_conveyor', x: gridPt(2, 2).x, y: gridPt(2, 2).y, w: 72, h: 64 },
        { type: 'tile_teleport_a', x: gridPt(0, 2).x, y: gridPt(0, 2).y, w: 70, h: 64 },
        { type: 'tile_teleport_b', x: gridPt(4, 3).x, y: gridPt(4, 3).y, w: 70, h: 64 }
      ]
    }
  };

  var CHAPTER_STAGE_VISUALS = {
    1: [
      { bgKey: 'bg_lv01', ambientTint: null, weather: null, stageLabel: '冷藏清冷夜' },
      { bgKey: 'bg_lv03', ambientTint: null, weather: 'snow', stageLabel: '极寒冰霜室' },
      { bgKey: 'bg_lv05', ambientTint: 'rgba(251, 191, 36, 0.14)', weather: null, stageLabel: '暖夜冰箱灯' },
      { bgKey: 'bg_lv07', ambientTint: 'rgba(147, 197, 253, 0.16)', weather: 'snowstorm', stageLabel: '暴风雪雾库' },
      { bgKey: 'bg_lv09', ambientTint: 'rgba(239, 68, 68, 0.14)', weather: 'neon', stageLabel: '红警霓虹夜' }
    ],
    2: [
      { bgKey: 'bg_lv11', ambientTint: null, weather: null, stageLabel: '明火暖灶台' },
      { bgKey: 'bg_lv13', ambientTint: null, weather: null, stageLabel: '备菜木案台' },
      { bgKey: 'bg_lv15', ambientTint: 'rgba(249, 115, 22, 0.15)', weather: 'sparks', stageLabel: '大火金焰阵' },
      { bgKey: 'bg_lv17', ambientTint: 'rgba(148, 163, 184, 0.16)', weather: 'steam', stageLabel: '深夜蒸汽夜' },
      { bgKey: 'bg_lv19', ambientTint: 'rgba(220, 38, 38, 0.16)', weather: 'sparks', stageLabel: '爆炒红光阵' }
    ],
    3: [
      { bgKey: 'bg_lv21', ambientTint: null, weather: null, stageLabel: '温馨木餐桌' },
      { bgKey: 'bg_lv23', ambientTint: null, weather: 'gold', stageLabel: '烛光午夜席' },
      { bgKey: 'bg_lv25', ambientTint: 'rgba(253, 224, 71, 0.13)', weather: null, stageLabel: '奶油暖甜夜' },
      { bgKey: 'bg_lv27', ambientTint: 'rgba(56, 189, 248, 0.16)', weather: 'snow', stageLabel: '月光蓝调席' },
      { bgKey: 'bg_lv29', ambientTint: 'rgba(245, 158, 11, 0.16)', weather: 'gold', stageLabel: '金烛盛宴夜' }
    ],
    4: [
      { bgKey: 'bg_lv31', ambientTint: null, weather: null, stageLabel: '蓝紫外卖柜' },
      { bgKey: 'bg_lv33', ambientTint: null, weather: 'rain', stageLabel: '雨夜霓虹街' },
      { bgKey: 'bg_lv35', ambientTint: 'rgba(52, 211, 153, 0.14)', weather: 'neon', stageLabel: '极光绿夜色' },
      { bgKey: 'bg_lv37', ambientTint: 'rgba(99, 102, 241, 0.18)', weather: 'storm', stageLabel: '暴雨闪电夜' },
      { bgKey: 'bg_lv39', ambientTint: 'rgba(168, 85, 247, 0.18)', weather: 'storm', stageLabel: '紫电警报夜' }
    ],
    5: [
      { bgKey: 'bg_lv41', ambientTint: null, weather: null, stageLabel: '日式暖木堂' },
      { bgKey: 'bg_lv43', ambientTint: null, weather: 'gold', stageLabel: '红灯笼祭夜' },
      { bgKey: 'bg_lv45', ambientTint: 'rgba(244, 114, 182, 0.13)', weather: 'sakura', stageLabel: '樱花微风夜' },
      { bgKey: 'bg_lv47', ambientTint: 'rgba(251, 146, 60, 0.14)', weather: 'steam', stageLabel: '深夜微醺夜' },
      { bgKey: 'bg_lv49', ambientTint: 'rgba(239, 68, 68, 0.15)', weather: 'gold', stageLabel: '祭典金红夜' }
    ],
    6: [
      { bgKey: 'bg_lv51', ambientTint: null, weather: null, stageLabel: '烟火烧烤摊' },
      { bgKey: 'bg_lv53', ambientTint: null, weather: 'sparks', stageLabel: '炭火余烬夜' },
      { bgKey: 'bg_lv55', ambientTint: 'rgba(168, 85, 247, 0.14)', weather: 'neon', stageLabel: '晚风霓虹摊' },
      { bgKey: 'bg_lv57', ambientTint: 'rgba(234, 88, 12, 0.16)', weather: 'sparks', stageLabel: '爆烤烈焰夜' },
      { bgKey: 'bg_lv59', ambientTint: 'rgba(220, 38, 38, 0.18)', weather: 'sparks', stageLabel: '焦金红焰夜' }
    ],
    7: [
      { bgKey: 'bg_lv61', ambientTint: null, weather: null, stageLabel: '烟火夜市街' },
      { bgKey: 'bg_lv63', ambientTint: null, weather: 'neon', stageLabel: '赛博霓虹海' },
      { bgKey: 'bg_lv65', ambientTint: 'rgba(56, 189, 248, 0.14)', weather: 'gold', stageLabel: '星光夜市夜' },
      { bgKey: 'bg_lv67', ambientTint: 'rgba(236, 72, 153, 0.15)', weather: 'neon', stageLabel: '粉青电音夜' },
      { bgKey: 'bg_lv69', ambientTint: 'rgba(168, 85, 247, 0.17)', weather: 'gold', stageLabel: '狂欢紫金夜' }
    ],
    8: [
      { bgKey: 'bg_lv71', ambientTint: null, weather: null, stageLabel: '御膳朱红殿' },
      { bgKey: 'bg_lv73', ambientTint: null, weather: 'gold', stageLabel: '金龙御宴殿' },
      { bgKey: 'bg_lv75', ambientTint: 'rgba(239, 68, 68, 0.15)', weather: 'sparks', stageLabel: '沸腾红汤殿' },
      { bgKey: 'bg_lv77', ambientTint: 'rgba(250, 204, 21, 0.16)', weather: 'gold', stageLabel: '皇城金雨殿' },
      { bgKey: 'bg_lv79', ambientTint: 'rgba(220, 38, 38, 0.18)', weather: 'sparks', stageLabel: '魔王金红殿' }
    ]
  };

  // ==================== V16: 80-LEVEL UNIQUE ROUTE LIBRARY & BG PIPELINE ====================
  var LevelBgManifest = {};
  for (var _bgi = 1; _bgi <= 80; _bgi++) {
    var _bgPad = _bgi < 10 ? ('0' + _bgi) : String(_bgi);
    LevelBgManifest['bg_lv' + _bgPad] = 'assets/bg/bg_lv' + _bgPad + '.jpg';
  }

  function _segH(r, c1, c2) {
    var out = [];
    var step = c2 >= c1 ? 1 : -1;
    for (var c = c1; c !== c2 + step; c += step) out.push([r, c]);
    return out;
  }
  function _joinSegs() {
    var out = [];
    for (var a = 0; a < arguments.length; a++) {
      var s = arguments[a];
      for (var i = 0; i < s.length; i++) {
        var p = s[i];
        if (out.length === 0 || out[out.length - 1][0] !== p[0] || out[out.length - 1][1] !== p[1]) out.push(p);
      }
    }
    return out;
  }
  function _makeS(startC, mid1C, r1, r2, mid2C) {
    var out = [];
    for (var r = 0; r <= r1; r++) out.push([r, startC]);
    var h1 = _segH(r1, startC, mid1C);
    for (var i1 = 0; i1 < h1.length; i1++) out.push(h1[i1]);
    for (var rA = r1; rA <= r2; rA++) out.push([rA, mid1C]);
    var h2 = _segH(r2, mid1C, mid2C);
    for (var i2 = 0; i2 < h2.length; i2++) out.push(h2[i2]);
    for (var rB = r2; rB <= 6; rB++) out.push([rB, mid2C]);
    return _joinSegs(out);
  }
  function _makeDual(sA, mA, rA, sB, mB, rB, rMerge, endC) {
    var lA = [];
    for (var r = 0; r <= rA; r++) lA.push([r, sA]);
    var hA = _segH(rA, sA, mA);
    for (var i1 = 0; i1 < hA.length; i1++) lA.push(hA[i1]);
    for (var r1 = rA; r1 <= rMerge; r1++) lA.push([r1, mA]);
    var mAh = _segH(rMerge, mA, endC);
    for (var i2 = 0; i2 < mAh.length; i2++) lA.push(mAh[i2]);
    for (var r2 = rMerge; r2 <= 6; r2++) lA.push([r2, endC]);
    var lB = [];
    for (var rb = 0; rb <= rB; rb++) lB.push([rb, sB]);
    var hB = _segH(rB, sB, mB);
    for (var j1 = 0; j1 < hB.length; j1++) lB.push(hB[j1]);
    for (var r3 = rB; r3 <= rMerge; r3++) lB.push([r3, mB]);
    var mBh = _segH(rMerge, mB, endC);
    for (var j2 = 0; j2 < mBh.length; j2++) lB.push(mBh[j2]);
    for (var r4 = rMerge; r4 <= 6; r4++) lB.push([r4, endC]);
    return [_joinSegs(lA), _joinSegs(lB)];
  }
  function _routeSig(lanesCoords) {
    return lanesCoords.map(function (l) {
      return l.map(function (p) { return p[0] + ',' + p[1]; }).join('>');
    }).join('|');
  }
  function _buildUniquePools() {
    var singles = [];
    var sSeen = {};
    var addS = function (l) {
      if (!l || l.length < 7 || l[0][0] !== 0 || l[l.length - 1][0] !== 6) return;
      var vis = {};
      for (var i = 0; i < l.length; i++) {
        var r = l[i][0], c = l[i][1];
        if (r < 0 || r > 6 || c < 0 || c > 5) return;
        var k = r + ',' + c;
        if (vis[k]) return;
        vis[k] = true;
        if (i > 0 && (Math.abs(r - l[i - 1][0]) + Math.abs(c - l[i - 1][1]) !== 1)) return;
      }
      var sg = _routeSig([l]);
      if (!sSeen[sg]) { sSeen[sg] = true; singles.push(l); }
    };
    addS(CH1_LANES[0]);
    addS(MIRROR_S_LANES[0]);
    addS(_joinSegs(_segH(0, 0, 5), [[1, 5], [2, 5], [3, 5], [4, 5]], _segH(4, 5, 0), [[5, 0], [6, 0]]));
    addS(_joinSegs(_segH(0, 5, 0), [[1, 0], [2, 0], [3, 0], [4, 0]], _segH(4, 0, 5), [[5, 5], [6, 5]]));
    addS(Z_SHARP_LANES[0]);
    addS(_joinSegs([[0, 1]], _segH(0, 1, 4), [[1, 4], [2, 4], [3, 4], [4, 4], [5, 4]], _segH(5, 4, 1), [[6, 1]]));
    addS(_joinSegs([[0, 0], [1, 0]], _segH(1, 0, 5), [[2, 5], [3, 5]], _segH(3, 5, 2), [[4, 2], [5, 2], [6, 2]]));
    addS(_joinSegs([[0, 5], [1, 5]], _segH(1, 5, 0), [[2, 0], [3, 0]], _segH(3, 0, 3), [[4, 3], [5, 3], [6, 3]]));
    addS(_joinSegs([[0, 3], [1, 3]], _segH(1, 3, 0), [[2, 0], [3, 0], [4, 0], [5, 0]], _segH(5, 0, 4), [[6, 4]]));
    addS(_joinSegs([[0, 2], [1, 2]], _segH(1, 2, 5), [[2, 5], [3, 5], [4, 5], [5, 5]], _segH(5, 5, 1), [[6, 1]]));
    var rPairs = [[0, 2], [0, 3], [0, 4], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5]];
    var cTriples = [[0, 4, 1], [0, 5, 2], [1, 5, 0], [2, 5, 1], [3, 0, 4], [4, 0, 3], [5, 1, 4], [5, 0, 3], [4, 1, 5], [1, 4, 2], [2, 0, 5], [3, 5, 0], [0, 3, 5], [5, 2, 0]];
    for (var rp = 0; rp < rPairs.length; rp++) {
      for (var ct = 0; ct < cTriples.length; ct++) {
        var t3 = cTriples[ct];
        if (Math.abs(t3[0] - t3[1]) >= 2 && Math.abs(t3[1] - t3[2]) >= 2) {
          addS(_makeS(t3[0], t3[1], rPairs[rp][0], rPairs[rp][1], t3[2]));
        }
      }
    }

    var duals = [];
    var dSeen = {};
    var addD = function (ls) {
      if (!ls || ls.length !== 2) return;
      for (var li = 0; li < 2; li++) {
        var l = ls[li];
        if (!l || l.length < 7 || l[0][0] !== 0 || l[l.length - 1][0] !== 6) return;
        var vis = {};
        for (var i = 0; i < l.length; i++) {
          var r = l[i][0], c = l[i][1];
          if (r < 0 || r > 6 || c < 0 || c > 5) return;
          var k = r + ',' + c;
          if (vis[k]) return;
          vis[k] = true;
          if (i > 0 && (Math.abs(r - l[i - 1][0]) + Math.abs(c - l[i - 1][1]) !== 1)) return;
        }
      }
      var sg = _routeSig(ls);
      if (!dSeen[sg]) { dSeen[sg] = true; duals.push(ls); }
    };
    addD(CH2_LANES);
    addD(CH5_LANES);
    var dSpecs = [
      [0, 2, 1, 5, 3, 1, 4, 2], [0, 1, 2, 5, 4, 2, 5, 3], [1, 0, 1, 4, 5, 1, 4, 2],
      [0, 3, 2, 5, 2, 2, 5, 2], [1, 3, 1, 4, 2, 1, 3, 2], [0, 2, 2, 4, 4, 1, 4, 3],
      [0, 1, 1, 4, 3, 2, 4, 2], [2, 0, 1, 5, 4, 2, 5, 2], [1, 4, 2, 5, 2, 1, 4, 3],
      [0, 4, 1, 5, 1, 1, 3, 3], [0, 2, 3, 5, 4, 2, 5, 3], [1, 2, 2, 5, 3, 3, 5, 2],
      [0, 1, 3, 5, 4, 3, 4, 2], [2, 0, 2, 3, 5, 2, 5, 3], [0, 3, 1, 4, 5, 2, 5, 3],
      [1, 0, 2, 5, 2, 2, 5, 1], [0, 2, 1, 3, 5, 1, 5, 4], [0, 1, 1, 5, 4, 1, 3, 2],
      [1, 3, 2, 4, 5, 1, 5, 4], [0, 2, 2, 5, 4, 1, 4, 1], [2, 4, 1, 5, 1, 2, 5, 3],
      [0, 3, 1, 5, 2, 1, 4, 4], [1, 2, 1, 4, 5, 2, 4, 3], [0, 4, 2, 5, 2, 2, 4, 3],
      [0, 1, 2, 3, 5, 2, 4, 4], [2, 1, 1, 5, 3, 2, 5, 2], [0, 2, 1, 4, 5, 2, 5, 3],
      [1, 0, 1, 5, 3, 1, 5, 2], [0, 3, 2, 5, 4, 1, 5, 2], [1, 4, 1, 3, 0, 2, 5, 2],
      // v1.9.0 扩充双路池，支持全8章交叉融合双路且保持80/80唯一路线签名
      [0, 1, 1, 5, 4, 2, 5, 3], [0, 2, 2, 5, 3, 2, 4, 2], [1, 0, 2, 4, 5, 2, 4, 3],
      [0, 3, 1, 5, 4, 2, 4, 2], [1, 2, 1, 5, 3, 2, 4, 2], [0, 1, 2, 4, 5, 1, 5, 3],
      [2, 0, 1, 4, 5, 1, 4, 2], [0, 2, 3, 5, 3, 3, 5, 2], [1, 0, 1, 5, 4, 2, 5, 2],
      [0, 1, 1, 5, 3, 1, 4, 3], [1, 2, 2, 4, 5, 2, 5, 3], [0, 2, 1, 5, 4, 2, 4, 3],
      [2, 1, 2, 5, 4, 1, 4, 2], [0, 3, 2, 5, 4, 2, 4, 3], [1, 0, 2, 5, 3, 1, 4, 2],
      [0, 1, 2, 5, 3, 2, 4, 3], [1, 3, 1, 5, 4, 2, 5, 2], [0, 2, 2, 4, 5, 2, 4, 2]
    ];
    for (var di = 0; di < dSpecs.length; di++) {
      var ds = dSpecs[di];
      addD(_makeDual(ds[0], ds[1], ds[2], ds[3], ds[4], ds[5], ds[6], ds[7]));
    }
    return { singles: singles, duals: duals };
  }

  // v1.9.0: 寻找 2~3 格连续非路径格作为《保卫萝卜》经典可拖动滑轨餐车 (sliderRail)
  function _findSliderRail(pathMap, preferOrient) {
    var best = null;
    var bestScore = -9999;
    var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    var orients = preferOrient === 'v' ? ['v', 'h'] : ['h', 'v'];
    for (var oi = 0; oi < orients.length; oi++) {
      var orient = orients[oi];
      for (var len = 3; len >= 2; len--) {
        if (orient === 'h') {
          for (var r = 1; r <= GRID.ROWS - 2; r++) {
            for (var c = 0; c <= GRID.COLS - len; c++) {
              var ok = true;
              var adjSum = 0;
              var nodes = [];
              for (var k = 0; k < len; k++) {
                if (pathMap[r + ',' + (c + k)]) { ok = false; break; }
                nodes.push([r, c + k]);
                for (var d = 0; d < 4; d++) {
                  if (pathMap[(r + dirs[d][0]) + ',' + (c + k + dirs[d][1])]) adjSum++;
                }
              }
              if (!ok || adjSum < 1) continue;
              var centerDist = Math.abs(r - 3) + Math.abs((c + (len - 1) * 0.5) - 2.5);
              var sc = len * 25 + adjSum * 8 - centerDist * 4 + (oi === 0 ? 12 : 0);
              if (sc > bestScore) {
                bestScore = sc;
                best = { orientation: 'h', nodes: nodes, activeIndex: Math.floor(len / 2) };
              }
            }
          }
        } else {
          for (var c2 = 1; c2 <= GRID.COLS - 2; c2++) {
            for (var r2 = 1; r2 <= GRID.ROWS - len; r2++) {
              var ok2 = true;
              var adjSum2 = 0;
              var nodes2 = [];
              for (var k2 = 0; k2 < len; k2++) {
                if (pathMap[(r2 + k2) + ',' + c2]) { ok2 = false; break; }
                nodes2.push([r2 + k2, c2]);
                for (var d2 = 0; d2 < 4; d2++) {
                  if (pathMap[(r2 + k2 + dirs[d2][0]) + ',' + (c2 + dirs[d2][1])]) adjSum2++;
                }
              }
              if (!ok2 || adjSum2 < 1) continue;
              var centerDist2 = Math.abs((r2 + (len - 1) * 0.5) - 3) + Math.abs(c2 - 2.5);
              var sc2 = len * 25 + adjSum2 * 8 - centerDist2 * 4 + (oi === 0 ? 12 : 0);
              if (sc2 > bestScore) {
                bestScore = sc2;
                best = { orientation: 'v', nodes: nodes2, activeIndex: Math.floor(len / 2) };
              }
            }
          }
        }
        if (best && len === 3) return best;
      }
    }
    return best;
  }

  function _compileLevelRoute(lv, ch, lanesCoords, opts) {
    opts = opts || {};
    var pathMap = {};
    var pathCells = [];
    for (var li = 0; li < lanesCoords.length; li++) {
      for (var pi = 0; pi < lanesCoords[li].length; pi++) {
        var r = lanesCoords[li][pi][0], c = lanesCoords[li][pi][1];
        var key = r + ',' + c;
        if (!pathMap[key]) { pathMap[key] = true; pathCells.push([r, c]); }
      }
    }

    // v1.9.0: 提前引入可拖动滑轨餐车（Lv.6, Lv.10 首发，后续全章穿插）
    var wantRail = !!opts.wantRail;
    var sliderRail = wantRail ? _findSliderRail(pathMap, opts.railOrient || (lv % 2 === 0 ? 'h' : 'v')) : null;
    var railNodeMap = {};
    if (sliderRail) {
      for (var rni = 0; rni < sliderRail.nodes.length; rni++) {
        railNodeMap[sliderRail.nodes[rni][0] + ',' + sliderRail.nodes[rni][1]] = true;
      }
    }

    var candidates = [];
    for (var rr = 0; rr < GRID.ROWS; rr++) {
      for (var cc = 0; cc < GRID.COLS; cc++) {
        var ck = rr + ',' + cc;
        if (pathMap[ck] || railNodeMap[ck]) continue;
        var adj = 0;
        var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (var d = 0; d < 4; d++) {
          if (pathMap[(rr + dirs[d][0]) + ',' + (cc + dirs[d][1])]) adj++;
        }
        candidates.push({ row: rr, col: cc, adj: adj, score: adj * 10 - Math.abs(rr - 3) - Math.abs(cc - 2.5) });
      }
    }
    candidates.sort(function (a, b) { return b.score - a.score; });

    var buffTypes = ['atk', 'aspd', 'crit', 'range'];
    var buffCount = Math.min(4, Math.max(2, ch <= 2 ? 2 : (ch <= 5 ? 3 : 4)));
    var slots = [];
    var railSlotCount = 0;
    if (sliderRail) {
      var activeNode = sliderRail.nodes[sliderRail.activeIndex] || sliderRail.nodes[0];
      slots.push({ row: activeNode[0], col: activeNode[1], buffType: null, isSlider: true });
      railSlotCount = 1;
    }

    // v1.9.0 满格保卫萝卜密度规则：10~16 盘位 + 6~10 可击碎障碍（含黄金宝箱）+ 其余非路径格全部填充场景道具
    var desiredBreak = lv === 1 ? 0 : (opts.breakTarget || (lv === 9 ? 9 : (lv % 10 === 0 ? 8 : Math.min(9, 6 + (lv % 3)))));
    var slotTarget = 0;
    if (lv === 2 && VARIANT_TEMPLATES.mirror_s && VARIANT_TEMPLATES.mirror_s.slots) {
      // Lv.2 兼容老测试：保持 12 个盘位在 col∈[1..4]，其余 13 格塞满障碍物+道具
      var usedS2 = {};
      for (var ms = 0; ms < VARIANT_TEMPLATES.mirror_s.slots.length; ms++) {
        var mSlot = VARIANT_TEMPLATES.mirror_s.slots[ms];
        if (!pathMap[mSlot.row + ',' + mSlot.col] && !railNodeMap[mSlot.row + ',' + mSlot.col]) {
          slots.push({ row: mSlot.row, col: mSlot.col, buffType: mSlot.buffType || undefined });
          usedS2[mSlot.row + ',' + mSlot.col] = true;
        }
      }
      candidates = candidates.filter(function (c) { return !usedS2[c.row + ',' + c.col]; });
      slotTarget = 0;
    } else {
      var minBreak = lv === 1 ? 0 : 6;
      var maxSlotsForNonPath = Math.max(10, Math.min(16, candidates.length + railSlotCount - minBreak));
      var targetTotalSlots = Math.min(maxSlotsForNonPath, Math.max(10, Math.min(15, Math.round((candidates.length + railSlotCount) * 0.62))));
      slotTarget = Math.max(0, targetTotalSlots - railSlotCount);
      for (var si = 0; si < slotTarget && si < candidates.length; si++) {
        var slotObj = { row: candidates[si].row, col: candidates[si].col };
        if (si < buffCount) slotObj.buffType = buffTypes[(si + lv) % buffTypes.length];
        slots.push(slotObj);
      }
    }

    var obstacles = [];
    var breakTypes = ['breakable_egg', 'breakable_ice_cube', 'breakable_spice_jar', 'breakable_vault'];
    var remAfterSlots = candidates.length - slotTarget;
    var breakTarget = lv === 1 ? 0 : Math.min(remAfterSlots, Math.max(Math.min(6, remAfterSlots), Math.min(10, desiredBreak)));
    var brkPlaced = 0;
    for (var bi = slotTarget; bi < candidates.length && brkPlaced < breakTarget; bi++) {
      var bc = candidates[bi];
      var bType;
      if (lv === 4 && brkPlaced < 3) {
        bType = 'breakable_spice_jar';
      } else if (lv === 9 && brkPlaced < 3) {
        bType = 'breakable_vault';
      } else if (lv % 10 === 0 && brkPlaced < 2) {
        bType = 'breakable_vault';
      } else if (brkPlaced === 0) {
        bType = 'breakable_egg';
      } else if (brkPlaced === 1) {
        bType = 'breakable_vault';
      } else if (brkPlaced === 2) {
        bType = 'breakable_ice_cube';
      } else if (brkPlaced === 3) {
        bType = 'breakable_spice_jar';
      } else {
        bType = breakTypes[(lv + brkPlaced) % breakTypes.length];
      }
      var isVault = bType === 'breakable_vault';
      var hpVal = isVault ? (180 + ch * 25) : (100 + ch * 15);
      var bPt = gridPt(bc.row, bc.col);
      obstacles.push({
        type: bType,
        breakable: true,
        hp: hpVal,
        maxHp: hpVal,
        bountyGold: isVault ? 160 : 80,
        row: bc.row,
        col: bc.col,
        buffType: isVault ? ((lv + brkPlaced) % 2 === 0 ? 'crit' : 'aspd') : buffTypes[(lv + brkPlaced) % buffTypes.length],
        x: bPt.x,
        y: bPt.y,
        w: 72,
        h: 72
      });
      brkPlaced++;
    }

    // 剩余全部空白非路径格填充主题装饰道具（保证整盘非路径格填充率 >= 95%，空白格 <= 1）
    var decoTypes = ch === 1 ? ['milk', 'egg_tray'] : (ch === 2 ? ['pot', 'bowl'] : (ch === 3 ? ['cheese_block', 'cake_box'] : (ch === 4 ? ['locker_post'] : (ch === 5 ? ['barrel'] : (ch === 6 ? ['bbq_grill', 'beer_crate'] : (ch === 7 ? ['ice_cooler', 'lantern_post'] : ['hotpot_cauldron', 'spice_rack']))))));
    var decAdded = 0;
    for (var oi = slotTarget + brkPlaced; oi < candidates.length; oi++) {
      var oc = candidates[oi];
      var oPt = gridPt(oc.row, oc.col);
      obstacles.push({
        type: decoTypes[(lv + decAdded) % decoTypes.length],
        row: oc.row,
        col: oc.col,
        x: oPt.x,
        y: oPt.y,
        w: 72,
        h: 72
      });
      decAdded++;
    }

    var wantTunnel = !!opts.wantTunnel || ch === 4 || (ch === 8 && (lv % 2 === 0 || lv === 80));
    var tunnel = null;
    if (wantTunnel) {
      var tLane = lanesCoords[0];
      var midIdx = Math.max(2, Math.min(tLane.length - 4, Math.floor(tLane.length * 0.42)));
      var tCells = tLane.slice(midIdx, midIdx + 3);
      var minX = 9999, maxX = -9999, minY = 9999, maxY = -9999;
      for (var tc = 0; tc < tCells.length; tc++) {
        var tp = gridPt(tCells[tc][0], tCells[tc][1]);
        if (tp.x - 42 < minX) minX = tp.x - 42;
        if (tp.x + 42 > maxX) maxX = tp.x + 42;
        if (tp.y - 38 < minY) minY = tp.y - 38;
        if (tp.y + 38 > maxY) maxY = tp.y + 38;
      }
      tunnel = { cells: tCells, minX: minX, maxX: maxX, minY: minY, maxY: maxY, cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5 };
    }

    var specialTiles = [];
    var l0 = lanesCoords[0];
    var usedTilePos = {};
    var addTileUnique = function (type, idx, extra) {
      var clamped = Math.max(1, Math.min(l0.length - 2, idx));
      var cell = l0[clamped];
      var k = cell[0] + ',' + cell[1];
      if (usedTilePos[k]) return false;
      usedTilePos[k] = true;
      var pt = gridPt(cell[0], cell[1]);
      var obj = { type: type, x: pt.x, y: pt.y, w: 74, h: 66 };
      if (extra) {
        for (var ek in extra) if (Object.prototype.hasOwnProperty.call(extra, ek)) obj[ek] = extra[ek];
      }
      specialTiles.push(obj);
      return true;
    };

    var wantTeleport = !!opts.wantTeleport || ch === 5 || (ch === 7 && lv % 2 === 1) || (ch === 8 && lv >= 74);
    if (wantTeleport && l0.length >= 8) {
      var aIdx = Math.min(l0.length - 5, 2);
      var bIdx = Math.min(l0.length - 2, Math.max(aIdx + 3, l0.length - 4));
      var pa1 = gridPt(l0[aIdx][0], l0[aIdx][1]), pb1 = gridPt(l0[bIdx][0], l0[bIdx][1]);
      usedTilePos[l0[aIdx][0] + ',' + l0[aIdx][1]] = true;
      usedTilePos[l0[bIdx][0] + ',' + l0[bIdx][1]] = true;
      specialTiles.push({ type: 'tile_teleport_a', pairId: 0, x: pa1.x, y: pa1.y, w: 72, h: 64 });
      specialTiles.push({ type: 'tile_teleport_b', pairId: 0, x: pb1.x, y: pb1.y, w: 72, h: 64 });
      if ((ch === 5 || lv === 80) && lv % 2 === 0 && l0.length >= 13) {
        var a2 = 5, b2 = l0.length - 2;
        if (!usedTilePos[l0[a2][0] + ',' + l0[a2][1]] && !usedTilePos[l0[b2][0] + ',' + l0[b2][1]]) {
          var pa2 = gridPt(l0[a2][0], l0[a2][1]), pb2 = gridPt(l0[b2][0], l0[b2][1]);
          usedTilePos[l0[a2][0] + ',' + l0[a2][1]] = true;
          usedTilePos[l0[b2][0] + ',' + l0[b2][1]] = true;
          specialTiles.push({ type: 'tile_teleport_a', pairId: 1, x: pa2.x, y: pa2.y, w: 72, h: 64 });
          specialTiles.push({ type: 'tile_teleport_b', pairId: 1, x: pb2.x, y: pb2.y, w: 72, h: 64 });
        }
      }
    }

    if (lv === 2) {
      addTileUnique('tile_frost_pad', Math.floor(l0.length * 0.45));
    }
    if (lv === 4) {
      addTileUnique('tile_spice_pad', Math.floor(l0.length * 0.5));
    }

    var wantElem = !!opts.wantElem || ch === 6 || ch === 8;
    if (wantElem) {
      var elemList = ['tile_oil_slick', 'tile_spice_pad', 'tile_frost_pad'];
      var eIdxA = Math.min(l0.length - 3, 3);
      var eIdxB = Math.min(l0.length - 2, Math.max(eIdxA + 2, Math.floor(l0.length * 0.68)));
      if (!addTileUnique(elemList[lv % 3], eIdxA)) addTileUnique(elemList[lv % 3], eIdxA + 1);
      if (!addTileUnique(elemList[(lv + 1) % 3], eIdxB)) addTileUnique(elemList[(lv + 1) % 3], Math.max(1, eIdxB - 1));
    }

    var wantConveyor = !!opts.wantConveyor || ch === 7 || ch === 8;
    if (wantConveyor) {
      var cIdxA = Math.min(l0.length - 4, 2);
      var cIdxB = Math.min(l0.length - 2, Math.max(cIdxA + 2, Math.floor(l0.length * 0.55)));
      if (!addTileUnique('tile_conveyor', cIdxA)) addTileUnique('tile_conveyor', cIdxA + 1);
      if (!addTileUnique('tile_conveyor', cIdxB)) addTileUnique('tile_conveyor', Math.max(1, cIdxB - 1));
    }

    var builtLanes = [];
    for (var bl = 0; bl < lanesCoords.length; bl++) builtLanes.push(buildLane(lanesCoords[bl]));
    var chNames = ['冰箱长弯', '双路夹击', '环岛火力', '暗道突袭', '传送折跃', '冰火油滑', '夜市快攻', '终极复合'];
    var customCh1Names = {
      2: '冰箱冰霜初试',
      3: '冰箱双路夹击',
      4: '爆辣油罐连锁',
      5: '空间传送奇袭',
      6: '滑轨餐车首战',
      7: '冷柜地下暗道',
      8: '极速传送双攻',
      9: '黄金宝箱传送阵',
      10: '冰箱殿堂首领战'
    };
    return {
      levelId: lv,
      chapter: ch,
      name: lv === 80 ? '御膳金殿双核回环' : (customCh1Names[lv] ? ('第' + lv + '关·' + customCh1Names[lv]) : ('第' + lv + '关·' + chNames[ch - 1])),
      signature: _routeSig(lanesCoords),
      pathStyle: (CHAPTER_TERRAIN[ch] && CHAPTER_TERRAIN[ch].pathStyle) || 'fridge',
      pathSpeedScale: ch === 1 ? 1.35 : (ch === 7 ? 1.15 : 1.05),
      pathCells: pathCells,
      lanesCoords: lanesCoords,
      lanes: builtLanes,
      tunnel: tunnel,
      sliderRail: sliderRail,
      slots: slots,
      obstacles: obstacles,
      specialTiles: specialTiles
    };
  }

  var LEVEL_ROUTE_LIBRARY = {};
  (function initLevelRouteLibrary() {
    var pools = _buildUniquePools();
    var sIdx = 0, dIdx = 0;
    // v1.9.0: 第1章 10 关阶梯爆发（双路/传送门/滑轨/隧道/传送带/宝箱全登场），第2~8章交叉混搭
    var dualLevels = {
      3: true, 8: true, 10: true,
      11: true, 13: true, 15: true, 17: true, 19: true, 20: true,
      23: true, 26: true, 28: true, 30: true,
      33: true, 36: true, 39: true, 40: true,
      42: true, 45: true, 48: true, 50: true,
      53: true, 56: true, 59: true, 60: true,
      62: true, 65: true, 68: true, 70: true,
      71: true, 73: true, 75: true, 77: true, 79: true, 80: true
    };
    for (var lv = 1; lv <= 80; lv++) {
      var ch = Math.ceil(lv / 10);
      if (lv === 1) {
        var base1 = CHAPTER_TERRAIN[1];
        LEVEL_ROUTE_LIBRARY[1] = {
          levelId: 1, chapter: 1, name: base1.name, signature: _routeSig(CH1_LANES),
          pathStyle: base1.pathStyle, pathSpeedScale: 1.95,
          pathCells: base1.pathCells, lanesCoords: CH1_LANES, lanes: base1.lanes,
          tunnel: null, sliderRail: null, slots: base1.slots, obstacles: base1.obstacles, specialTiles: base1.specialTiles || []
        };
        sIdx++;
      } else {
        var isDual = !!dualLevels[lv];
        var opts = {
          wantRail: lv === 6 || lv === 10 || lv === 80 || (lv >= 12 && (lv % 3 === 0 || lv % 10 === 0)),
          railOrient: (lv === 6 || lv === 10 || lv === 80) ? 'h' : (lv % 2 === 0 ? 'h' : 'v'),
          wantTeleport: lv === 5 || lv === 9 || lv === 10 || lv === 16 || lv === 24 || lv === 35 || lv === 54 || lv === 64 || lv === 80,
          wantTunnel: lv === 7 || lv === 18 || lv === 27 || lv === 46 || lv === 57 || lv === 66 || lv === 80,
          wantConveyor: lv === 8 || lv === 19 || lv === 28 || lv === 38 || lv === 49 || lv === 58,
          wantElem: lv === 14 || lv === 22 || lv === 34 || lv === 44 || lv === 63
        };
        if (isDual) {
          LEVEL_ROUTE_LIBRARY[lv] = _compileLevelRoute(lv, ch, pools.duals[dIdx % pools.duals.length], opts);
          dIdx++;
        } else {
          LEVEL_ROUTE_LIBRARY[lv] = _compileLevelRoute(lv, ch, [pools.singles[sIdx % pools.singles.length]], opts);
          sIdx++;
        }
      }
    }
  })();

  function getLevelTerrainVariant(levelId, mode, endlessRot) {
    var lv = Math.max(1, levelId || 1);
    var clampedLv = mode === 'daily' ? (((lv - 1) % 80) + 1) : Math.max(1, Math.min(80, lv));
    var ch = mode === 'endless' ? ((endlessRot || 0) % 8) + 1 : Math.min(8, Math.ceil(clampedLv / 10));
    var base = CHAPTER_TERRAIN[ch] || CHAPTER_TERRAIN[1];
    var chCfg = CHAPTERS[ch - 1] || CHAPTERS[0];
    var lvPad = clampedLv < 10 ? ('0' + clampedLv) : String(clampedLv);
    var levelBgKey = mode === 'endless' ? null : ('bg_lv' + lvPad);

    if (mode !== 'endless' && clampedLv === 1) {
      return {
        levelId: 1,
        levelBgKey: 'bg_lv01',
        name: base.name,
        bgKey: 'bg_lv01',
        ambientTint: null,
        weather: null,
        stageLabel: '冷藏清冷夜',
        visualStage: 1,
        pathStyle: base.pathStyle,
        pathSpeedScale: 1.95,
        pathCells: base.pathCells,
        lanes: base.lanes,
        tunnel: base.tunnel || null,
        sliderRail: null,
        slots: base.slots,
        obstacles: base.obstacles,
        specialTiles: base.specialTiles || []
      };
    }

    var sub = ((clampedLv - 1) % 10) + 1;
    var stageIdx = Math.ceil(sub / 2);
    var stageList = CHAPTER_STAGE_VISUALS[ch] || CHAPTER_STAGE_VISUALS[1];
    var vis = stageList[Math.max(0, Math.min(stageList.length - 1, stageIdx - 1))] || { bgKey: levelBgKey || chCfg.bgKey, ambientTint: null, weather: null, stageLabel: '' };
    var bgKey = levelBgKey || vis.bgKey || chCfg.bgKey;
    var ambientTint = vis.ambientTint || null;
    var weather = vis.weather || null;
    var stageLabel = vis.stageLabel || '';

    if (mode === 'endless') {
      var endlessBgs = [
        'bg_endless_rooftop', 'bg_lv05', 'bg_lv15', 'bg_lv25',
        'bg_lv35', 'bg_lv45', 'bg_lv55', 'bg_lv65', 'bg_lv75'
      ];
      bgKey = endlessBgs[(endlessRot || 0) % endlessBgs.length];
      ambientTint = null;
      weather = ((endlessRot || 0) % 2 === 1) ? 'gold' : 'sparks';
      var orderEndless = ['s_curve', 'mirror_s', 'ring_island', 'z_sharp', 'dual_merge', 'conveyor_warp'];
      var eTpl = VARIANT_TEMPLATES[orderEndless[(endlessRot || 0) % 6]];
      var eLanes = [];
      for (var eli = 0; eli < eTpl.lanesCoords.length; eli++) eLanes.push(buildLane(eTpl.lanesCoords[eli]));
      return {
        levelId: lv,
        levelBgKey: null,
        name: eTpl.name,
        bgKey: bgKey,
        ambientTint: ambientTint,
        weather: weather,
        stageLabel: stageLabel,
        visualStage: stageIdx,
        pathStyle: base.pathStyle,
        pathSpeedScale: ch === 1 ? 1.35 : base.pathSpeedScale,
        pathCells: collectPathCells(eTpl.lanesCoords),
        lanes: eLanes,
        tunnel: null,
        sliderRail: null,
        slots: eTpl.slots,
        obstacles: eTpl.obstacles,
        specialTiles: eTpl.specialTiles || []
      };
    }

    var route = LEVEL_ROUTE_LIBRARY[clampedLv];
    if (route) {
      return {
        levelId: clampedLv,
        levelBgKey: levelBgKey,
        name: route.name,
        bgKey: levelBgKey,
        ambientTint: ambientTint,
        weather: weather,
        stageLabel: stageLabel,
        visualStage: stageIdx,
        pathStyle: route.pathStyle,
        pathSpeedScale: route.pathSpeedScale,
        pathCells: route.pathCells,
        lanes: route.lanes,
        tunnel: route.tunnel,
        sliderRail: route.sliderRail || null,
        slots: route.slots,
        obstacles: route.obstacles,
        specialTiles: route.specialTiles
      };
    }

    return {
      levelId: clampedLv,
      levelBgKey: levelBgKey,
      name: base.name,
      bgKey: levelBgKey,
      ambientTint: ambientTint,
      weather: weather,
      stageLabel: stageLabel,
      visualStage: stageIdx,
      pathStyle: base.pathStyle,
      pathSpeedScale: base.pathSpeedScale,
      pathCells: base.pathCells,
      lanes: base.lanes,
      tunnel: base.tunnel || null,
      sliderRail: null,
      slots: base.slots,
      obstacles: base.obstacles,
      specialTiles: base.specialTiles || []
    };
  }

  var STAR_CHESTS = [
    { id: 'star_5', stars: 5, label: '5★礼盒', coins: 200, ingredients: 10, shards: 3 },
    { id: 'star_15', stars: 15, label: '15★礼盒', coins: 500, ingredients: 25, shards: 6 },
    { id: 'star_30', stars: 30, label: '30★礼盒', coins: 1000, ingredients: 50, shards: 12 }
  ];

  var CHAPTERS = [
    { id: 1, name: '第1章 冰箱保卫战', shortName: '冰箱', bgKey: 'bg_lv01', openSlots: 8, hpScale: 1.0, bossId: 'boss_rat', themeColor: '#38BDF8', particleColor: '#7DD3FC' },
    { id: 2, name: '第2章 灶台攻防战', shortName: '灶台', bgKey: 'bg_lv11', openSlots: 10, hpScale: 2.6, bossId: 'boss_cockroach', themeColor: '#F97316', particleColor: '#FB923C' },
    { id: 3, name: '第3章 餐桌守卫战', shortName: '餐桌', bgKey: 'bg_lv21', openSlots: 12, hpScale: 3.4, bossId: 'boss_cat', themeColor: '#F59E0B', particleColor: '#FDE047' },
    { id: 4, name: '第4章 外卖柜夜战', shortName: '外卖柜', bgKey: 'bg_lv31', openSlots: 12, hpScale: 4.3, bossId: 'boss_fly', themeColor: '#6366F1', particleColor: '#818CF8' },
    { id: 5, name: '第5章 深夜食堂', shortName: '食堂', bgKey: 'bg_lv41', openSlots: 12, hpScale: 5.2, bossId: 'boss_raccoon', themeColor: '#EF4444', particleColor: '#F87171' },
    { id: 6, name: '第6章 炭火烧烤摊', shortName: '烧烤摊', bgKey: 'bg_lv51', openSlots: 12, hpScale: 5.4, bossId: 'boss_dog', themeColor: '#EA580C', particleColor: '#FB923C' },
    { id: 7, name: '第7章 霓虹夜市街', shortName: '夜市街', bgKey: 'bg_lv61', openSlots: 12, hpScale: 5.5, bossId: 'boss_seagull', themeColor: '#A855F7', particleColor: '#C084FC' },
    { id: 8, name: '第8章 御膳火锅宫', shortName: '火锅宫', bgKey: 'bg_lv71', openSlots: 12, hpScale: 6.0, bossId: 'boss_gourmet_king', themeColor: '#DC2626', particleColor: '#FACC15' }
  ];

  var FOODS = {
    food_01: {
      id: 'food_01', name: '汉堡队长', shortName: '汉堡', role: '均衡射手', culinaryRole: 'wok_melee', projType: 'burger',
      personality: '认真负责，夜宵军团灵魂队长', counterTip: '均衡输出并鼓舞全队攻速',
      baseAtk: 12, baseAspd: 1.2, hp: 120, range: 319, muzzleDist: 28, color: '#F59E0B', accent: '#EF4444', skillCd: 20,
      skillDesc: '每20秒全队攻速+15%（5秒）', unlockChapter: 1,
      forms: ['小汉堡', '双层汉堡', '巨无霸汉堡', '金边汉堡王', '夜宵守护者'],
      lines: ['夜宵在，我在！', '老鼠退散！', '合成完成，火力全开！']
    },
    food_02: {
      id: 'food_02', name: '薯条射手', shortName: '薯条', role: '高频对空', culinaryRole: 'crispy_ranged', projType: 'fries',
      personality: '话多手快，专治各种乱飞', counterTip: '优先点杀苍蝇/蚊子/蝙蝠/乌鸦',
      baseAtk: 6, baseAspd: 2.5, hp: 100, range: 488, muzzleDist: 28, color: '#FACC15', accent: '#DC2626', skillCd: 14,
      skillDesc: '优先对空；连射期间攻速翻倍', unlockChapter: 1,
      forms: ['小薯条', '中薯条', '大薯条', '薯条大炮', '金黄薯条塔'],
      lines: ['看我的连射！', '一根都不许偷！', '别跑别跑！']
    },
    food_03: {
      id: 'food_03', name: '奶茶法师', shortName: '奶茶', role: '减速控制', culinaryRole: 'flavor_support', projType: 'boba',
      personality: '温柔甜美，珍珠泼洒毫不留情', counterTip: '减速控制+范围破甲',
      baseAtk: 8, baseAspd: 1.0, hp: 110, range: 406, muzzleDist: 30, color: '#D97706', accent: '#FDE68A', skillCd: 12,
      skillDesc: '普攻减速30%（2秒）；范围泼洒破甲', unlockChapter: 1,
      forms: ['小杯奶茶', '中杯奶茶', '大杯奶茶', '珍珠奶茶塔', '夜宵奶茶仙子'],
      lines: ['慢一点哦~', '珍珠来啦！', '不许偷喝！']
    },
    food_04: {
      id: 'food_04', name: '包子肉盾', shortName: '包子', role: '前排坦克', culinaryRole: 'staple_tank', projType: 'steam',
      personality: '憨厚可靠，蒸汽围巾挡千军', counterTip: '前排阻挡地面敌人并蒸汽击退',
      baseAtk: 5, baseAspd: 0.6, hp: 300, range: 300, muzzleDist: 24, color: '#FFFBEB', accent: '#F59E0B', skillCd: 11,
      skillDesc: '阻挡同列地面敌人，蒸汽击退回血', unlockChapter: 1,
      forms: ['小包子', '大包子', '灌汤包', '包子将军', '夜宵包子山'],
      lines: ['我挡着！', '别过来！', '夜宵我护着！']
    },
    food_05: {
      id: 'food_05', name: '辣椒酱', shortName: '辣椒', role: '持续灼烧', culinaryRole: 'wok_melee', projType: 'flame',
      personality: '脾气火爆，瓶盖是战盔', counterTip: '克制厚盾蟑螂/甲虫/蜗牛',
      baseAtk: 10, baseAspd: 1.0, hp: 110, range: 344, muzzleDist: 28, color: '#EF4444', accent: '#FCA5A5', skillCd: 13,
      skillDesc: '灼烧5点/秒（叠3层）；扇形喷火清列', unlockChapter: 2,
      forms: ['小辣椒酱', '辣酱瓶', '火焰辣酱', '熔岩辣酱', '夜宵火神'],
      lines: ['辣不辣！', '烧退你们！', '我的夜宵我做主！']
    },
    food_06: {
      id: 'food_06', name: '冰淇淋', shortName: '冰激凌', role: '群体冰冻', culinaryRole: 'flavor_support', projType: 'ice',
      personality: '怕热又怕吵，甜筒就是法杖', counterTip: '冰冻打断流浪猫扑击与刺猬冲锋',
      baseAtk: 9, baseAspd: 0.8, hp: 110, range: 394, muzzleDist: 26, color: '#38BDF8', accent: '#F472B6', skillCd: 15,
      skillDesc: '15%概率冰冻1秒；全屏冰冻风暴', unlockChapter: 2,
      forms: ['小冰淇淋', '双球冰淇淋', '三球冰淇淋', '冰淇淋城堡', '夜宵冰雪女王'],
      lines: ['好冷好冷~', '冻住啦！', '别碰我的甜筒！']
    },
    food_07: {
      id: 'food_07', name: '披萨飞盘', shortName: '披萨', role: '范围溅射', culinaryRole: 'crispy_ranged', projType: 'pizza',
      personality: '爱炫技转圈，切片当飞盘', counterTip: '溅射清理蚂蚁/苍蝇/甲虫群',
      baseAtk: 16, baseAspd: 0.7, hp: 120, range: 431, muzzleDist: 28, color: '#FB923C', accent: '#FDE047', skillCd: 14,
      skillDesc: '溅射周围1格；飞盘弹跳5次', unlockChapter: 2,
      forms: ['小披萨', '整张披萨', '豪华披萨', '飞盘披萨', '夜宵披萨侠'],
      lines: ['看我转圈！', '一块都不许拿！', '飞盘来啦！']
    },
    food_08: {
      id: 'food_08', name: '寿司忍者', shortName: '寿司', role: '暴击刺客', culinaryRole: 'wok_melee', projType: 'sushi',
      personality: '沉默寡言，刀工快准狠', counterTip: '20%高暴击专秒首领与乌鸦',
      baseAtk: 18, baseAspd: 0.9, hp: 110, range: 369, muzzleDist: 26, color: '#F43F5E', accent: '#ECFDF5', skillCd: 16,
      skillDesc: '20%暴击/200%暴伤；召唤影分身', unlockChapter: 2,
      forms: ['小寿司', '双拼寿司', '豪华寿司船', '忍者寿司', '夜宵忍者大师'],
      lines: ['……', '目标锁定！', '一击退敌！']
    },
    food_09: {
      id: 'food_09', name: '饺子兄弟', shortName: '饺子', role: '双发射手', culinaryRole: 'crispy_ranged', projType: 'dumpling',
      personality: '兄弟齐心，一上场就是俩', counterTip: '3级后三发齐射火力翻倍',
      baseAtk: 14, baseAspd: 1.1, hp: 115, range: 425, muzzleDist: 24, color: '#FEF3C7', accent: '#F59E0B', skillCd: 14,
      skillDesc: '双发子弹，3级以上变三发齐射', unlockChapter: 3,
      forms: ['饺子双人组', '饺子三人组', '饺子小队', '饺子军团', '夜宵饺子王'],
      lines: ['我们一起上！', '一个都不能少！', '守住夜宵！']
    },
    food_10: {
      id: 'food_10', name: '拉面师傅', shortName: '拉面', role: '穿透射手', culinaryRole: 'crispy_ranged', projType: 'noodle',
      personality: '沉稳大师，面条化作长鞭', counterTip: '同列穿透3名敌人，克制后排蜘蛛',
      baseAtk: 14, baseAspd: 0.8, hp: 120, range: 513, muzzleDist: 28, color: '#FBBF24', accent: '#B91C1C', skillCd: 15,
      skillDesc: '穿透同列3名敌人；横扫一排', unlockChapter: 3,
      forms: ['小碗拉面', '大碗拉面', '豪华拉面', '拉面大师', '夜宵面神'],
      lines: ['面条来啦！', '一列都退下！', '汤都不许偷喝！']
    },
    food_11: {
      id: 'food_11', name: '蛋糕公主', shortName: '蛋糕', role: '辅助增益', culinaryRole: 'flavor_support', projType: 'cake',
      personality: '优雅奶油裙，团队最强应援', counterTip: '为上下左右邻格加攻速+15%与攻击+15%',
      baseAtk: 6, baseAspd: 0.8, hp: 120, range: 356, muzzleDist: 24, color: '#F472B6', accent: '#FFF1F2', skillCd: 16,
      skillDesc: '邻格美食攻击/攻速+15%；全队回血', unlockChapter: 3,
      forms: ['小蛋糕', '双层蛋糕', '三层蛋糕', '蛋糕城堡', '夜宵蛋糕女王'],
      lines: ['优雅地守夜宵~', '蜡烛点起来！', '不许偷吃蛋糕！']
    },
    food_12: {
      id: 'food_12', name: '榴莲大炮', shortName: '榴莲', role: '限定重炮', culinaryRole: 'crispy_ranged', projType: 'durian', animRig: 'rig_cannon',
      personality: '外表扎人内心软，威力霸道', counterTip: '2格超大溅射+全屏高伤眩晕',
      baseAtk: 40, baseAspd: 0.4, hp: 200, range: 538, muzzleDist: 34, color: '#84CC16', accent: '#FACC15', skillCd: 14,
      skillDesc: '2格超大溅射；全屏高伤眩晕', unlockChapter: 99,
      forms: ['小榴莲', '大榴莲', '榴莲炮塔', '黄金榴莲', '夜宵榴莲王'],
      lines: ['闻到没有！', '扎手吧！', '夜宵禁区！']
    },
    food_13: {
      id: 'food_13', name: '麻辣小龙虾', shortName: '小龙虾', role: '破甲近战', culinaryRole: 'staple_tank', projType: 'claw', animRig: 'rig_boxer',
      personality: '红甲将军，双螯破甲还能召虾兵', counterTip: '破甲20%+召唤迷你虾兵阻敌',
      baseAtk: 16, baseAspd: 1.1, hp: 160, range: 288, muzzleDist: 26, color: '#EF4444', accent: '#FACC15', skillCd: 12,
      skillDesc: '双钳破甲20%；每12秒召唤虾兵冲锋', unlockChapter: 4,
      forms: ['小龙虾', '铁甲龙虾', '红螯战将', '烈焰虾王', '黄金帝王螯神'],
      lines: ['夹住偷吃贼！', '虾兵出击！', '麻辣鲜香警告！']
    },
    food_14: {
      id: 'food_14', name: '烤冷面卷', shortName: '烤冷面', role: '穿透回旋', culinaryRole: 'crispy_ranged', projType: 'cold_noodle', animRig: 'rig_spinner',
      personality: '铁板高手，冷面飞盘去回双穿', counterTip: '去程与回程各穿透造成85%伤害',
      baseAtk: 13, baseAspd: 0.95, range: 413, muzzleDist: 28, color: '#F59E0B', accent: '#DC2626', skillCd: 13,
      skillDesc: '发射回旋烤冷面，去回双段穿透', unlockChapter: 4,
      forms: ['烤冷面', '加蛋冷面', '铁板卷王', '秘酱冷面宗', '黄金神厨冷面尊'],
      lines: ['刷酱加蛋！', '回旋飞盘斩！', '铁板滋滋响！']
    },
    food_15: {
      id: 'food_15', name: '羊肉串侠', shortName: '羊肉串', role: '扇形连射', culinaryRole: 'crispy_ranged', projType: 'skewer', animRig: 'rig_archer',
      personality: '豪爽烧烤侠，一次射出三根火签', counterTip: '扇形多签覆盖+暴击附带孜然灼烧',
      baseAtk: 12, baseAspd: 1.35, hp: 110, range: 425, muzzleDist: 28, color: '#B45309', accent: '#FB923C', skillCd: 13,
      skillDesc: '每次扇形射出3根燃烧竹签，暴击灼烧', unlockChapter: 4,
      forms: ['羊肉串', '炭烤串', '孜然双枪串', '烈火神签', '黄金烧烤大帝'],
      lines: ['撒点孜然！', '三签齐发！', '夜宵摊由我罩着！']
    },
    food_16: {
      id: 'food_16', name: '臭豆腐炼金师', shortName: '臭豆腐', role: '毒雾范围', culinaryRole: 'wok_melee', projType: 'tofu', animRig: 'rig_alchemist',
      personality: '闻着臭吃着香，秘制毒雾克硬甲', counterTip: '落地生成持续毒雾真实伤害+易伤',
      baseAtk: 11, baseAspd: 0.85, hp: 115, range: 363, muzzleDist: 26, color: '#475569', accent: '#4ADE80', skillCd: 14,
      skillDesc: '生成3.5秒毒雾区，真实伤害+易伤15%', unlockChapter: 5,
      forms: ['小臭豆腐', '炸豆腐', '秘制卤汁师', '翡翠毒阵师', '黄金百味毒尊'],
      lines: ['香迷糊了吧！', '秘制卤汁管够！', '偷吃怪快退散！']
    },
    food_17: {
      id: 'food_17', name: '冰粉精灵', shortName: '冰粉', role: '折射控场', culinaryRole: 'flavor_support', projType: 'ice_jelly', animRig: 'rig_mage',
      personality: '晶莹剔透，红糖冰晶连续折射', counterTip: '冰晶弹跳折射减速35%+概率冰冻',
      baseAtk: 10, baseAspd: 1.0, hp: 110, range: 419, muzzleDist: 26, color: '#7DD3FC', accent: '#F472B6', skillCd: 14,
      skillDesc: '冰晶命中折射弹跳，减速+概率冰冻', unlockChapter: 5,
      forms: ['小冰粉', '红糖冰粉', '水晶冰粉姬', '极光冰仙', '黄金琉璃冰后'],
      lines: ['清凉一夏~', '冰晶折射！', '解辣又控场！']
    },
    food_18: {
      id: 'food_18', name: '烤生蚝巨炮', shortName: '烤生蚝', role: '蓄力激光', culinaryRole: 'crispy_ranged', projType: 'oyster', animRig: 'rig_cannon',
      personality: '深夜海鲜重器，蒜蓉激光贯通全列', counterTip: '对首领与护盾怪额外造成45%伤害',
      baseAtk: 46, baseAspd: 0.45, hp: 180, range: 550, muzzleDist: 34, color: '#38BDF8', accent: '#FACC15', skillCd: 15,
      skillDesc: '贯通全列蒜蓉激光，对首领/护盾+45%伤', unlockChapter: 5,
      forms: ['生蚝', '蒜蓉生蚝', '珍珠电弧蚝', '深海电磁炮', '黄金深海炮皇'],
      lines: ['蒜蓉能量蓄满！', '全列贯穿！', '海鲜巨炮发射！']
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
    },
    {
      id: 'bbq_night',
      name: '深夜烧烤摊',
      badge: '小龙虾+羊肉串+生蚝',
      requires: ['food_13', 'food_15', 'food_18'],
      desc: '灼烧与破甲伤害+35%，击杀20%掉双倍币',
      color: '#EA580C',
      effects: { teamAtkBonus: 0.18, killGoldBonus: 3 }
    },
    {
      id: 'street_food',
      name: '夜市小吃街',
      badge: '烤冷面+臭豆腐+披萨',
      requires: ['food_14', 'food_16', 'food_07'],
      desc: '范围穿透+1，毒雾与火焰伤害+30%',
      color: '#22C55E',
      effects: { pierceBonus: 1, teamAtkBonus: 0.15 }
    },
    {
      id: 'ice_cool',
      name: '冰镇解腻组',
      badge: '冰粉+奶茶+冰淇淋',
      requires: ['food_17', 'food_03', 'food_06'],
      desc: '减速冰冻持续+50%，冰冻目标暴击+25%',
      color: '#38BDF8',
      effects: { critChanceBonus: 0.25 }
    },
    {
      id: 'iron_plate',
      name: '铁板双绝',
      badge: '烤冷面+包子',
      requires: ['food_14', 'food_04'],
      desc: '全队攻速+12%，包子护盾回血增强',
      color: '#F59E0B',
      effects: { aspdBonus: 0.12, tankRegenPct: 0.03 }
    }
  ];

  var SUMMON_ECONOMY = {
    FIRST_COST: 50,
    STEP: 15,
    MAX_COST: 160,
    ENDLESS_MAX_COST: 180,
    LV1_CURVE: [50, 70, 85, 100, 115, 130, 145, 160],
    CURVE: [50, 65, 80, 100, 115, 130, 145, 160],
    ENDLESS_CURVE: [50, 65, 80, 100, 120, 140, 160, 180]
  };

  function getSummonCostByCount(summonCount, levelId, mode) {
    var k = Math.max(0, summonCount || 0);
    if (mode === 'endless') {
      var eTable = SUMMON_ECONOMY.ENDLESS_CURVE;
      return k < eTable.length ? eTable[k] : SUMMON_ECONOMY.ENDLESS_MAX_COST;
    }
    var table = (!levelId || levelId <= 1) ? SUMMON_ECONOMY.LV1_CURVE : SUMMON_ECONOMY.CURVE;
    if (k < table.length) return table[k];
    return SUMMON_ECONOMY.MAX_COST;
  }

  var MERGE_ATK_MULTS = [1, 2.2, 5.06, 12.144, 30.36];

  function getLevelNormalHp(levelId) {
    var n = Math.max(1, levelId || 1);
    if (n <= 50) return Math.round(120 * Math.pow(1.18, n - 1));
    return Math.round(120 * Math.pow(1.18, 49) * Math.pow(1.045, n - 50));
  }

  var ENEMIES = {
    rat: { id: 'rat', name: '偷吃老鼠', hp: 120, hpMult: 1.0, shield: 0, speed: 56, gold: 10, radius: 32, flying: false, isElite: false, isBoss: false, color: '#64748B', accent: '#94A3B8', weakness: '薯条快速清理', desc: '抱着小奶酪的偷吃惯犯' },
    ant: { id: 'ant', name: '蚂蚁大军', hp: 72, hpMult: 0.6, shield: 0, speed: 95, gold: 7, radius: 26, flying: false, isElite: false, isBoss: false, color: '#475569', accent: '#A855F7', weakness: '披萨溅射、辣椒灼烧', desc: '排队搬运夜宵糖粒，速度极快' },
    elite_rat: { id: 'elite_rat', name: '护盾奶酪鼠', hp: 420, hpMult: 3.5, shield: 105, speed: 46, gold: 22, radius: 40, flying: false, isElite: true, isBoss: false, color: '#475569', accent: '#38BDF8', weakness: '高星合成火力集火', desc: '头顶奶酪盾牌的坦克老鼠' },
    cockroach: { id: 'cockroach', name: '蟑螂兄弟', hp: 280, hpMult: 2.3, shield: 115, speed: 46, gold: 16, radius: 34, flying: false, isElite: false, isBoss: false, color: '#4C1D95', accent: '#A78BFA', weakness: '辣椒灼烧、寿司暴击', desc: '戴着安全帽的硬壳偷吃客' },
    fly: { id: 'fly', name: '苍蝇侦察兵', hp: 72, hpMult: 0.6, shield: 0, speed: 84, gold: 10, radius: 27, flying: true, isElite: false, isBoss: false, color: '#334155', accent: '#34D399', weakness: '薯条对空点杀', desc: '飞行越过前排包子直扑后方' },
    cat: { id: 'cat', name: '流浪猫', hp: 180, hpMult: 1.5, shield: 0, speed: 76, gold: 24, radius: 34, flying: false, isElite: false, isBoss: false, color: '#6366F1', accent: '#A5B4FC', weakness: '冰淇淋冰冻、奶茶减速', desc: '跳跃扑晕最高级美食 2 秒' },
    snail: { id: 'snail', name: '蜗牛搬运工', hp: 480, hpMult: 4.0, shield: 0, speed: 26, gold: 38, radius: 38, flying: false, isElite: true, isBoss: false, color: '#115E59', accent: '#2DD4BF', weakness: '持续灼烧与暴击', desc: '超高血量但击退掉落大量金币' },
    spider: { id: 'spider', name: '蜘蛛织网者', hp: 144, hpMult: 1.2, shield: 0, speed: 48, gold: 20, radius: 28, flying: false, isElite: false, isBoss: false, color: '#312E81', accent: '#C084FC', weakness: '拉面穿透打后排', desc: '远程吐网降低美食攻速' },
    mosquito: { id: 'mosquito', name: '蚊子吸血鬼', hp: 72, hpMult: 0.6, shield: 0, speed: 82, gold: 16, radius: 26, flying: true, isElite: false, isBoss: false, color: '#581C87', accent: '#E879F9', weakness: '薯条高频集火', desc: '飞行吸取能量回复自身血量' },
    beetle: { id: 'beetle', name: '甲虫坦克', hp: 420, hpMult: 3.5, shield: 80, speed: 34, gold: 32, radius: 38, flying: false, isElite: true, isBoss: false, color: '#064E3B', accent: '#34D399', weakness: '灼烧和溅射伤害', desc: '正面硬甲减伤 40%' },
    bat: { id: 'bat', name: '蝙蝠夜行者', hp: 108, hpMult: 0.9, shield: 0, speed: 70, gold: 20, radius: 28, flying: true, isElite: false, isBoss: false, color: '#3B0764', accent: '#C084FC', weakness: '减速或冰冻后必中', desc: '飞行飘忽，自带 25% 闪避' },
    hedgehog: { id: 'hedgehog', name: '刺猬滚滚', hp: 216, hpMult: 1.8, shield: 0, speed: 58, gold: 24, radius: 32, flying: false, isElite: false, isBoss: false, color: '#3F3F46', accent: '#A1A1AA', weakness: '冰冻打断滚动冲锋', desc: '周期缩成球加速冲锋' },
    crow: { id: 'crow', name: '乌鸦小偷', hp: 96, hpMult: 0.8, shield: 0, speed: 74, gold: 36, radius: 29, flying: true, isElite: false, isBoss: false, color: '#1E293B', accent: '#38BDF8', weakness: '寿司暴击秒杀返双倍币', desc: '出场偷走15币，击退返还36币' },
    gecko: { id: 'gecko', name: '壁虎盗贼', hp: 135, hpMult: 1.1, shield: 0, speed: 72, gold: 22, radius: 28, flying: false, isElite: false, isBoss: false, color: '#15803D', accent: '#4ADE80', weakness: '冰冻减速控制', desc: '动作敏捷的夜宵摊常客' },
    pigeon: { id: 'pigeon', name: '胖鸽子', hp: 110, hpMult: 0.9, shield: 0, speed: 68, gold: 20, radius: 29, flying: true, isElite: false, isBoss: false, color: '#64748B', accent: '#E2E8F0', weakness: '薯条对空连射', desc: '低空滑翔寻找掉落地面的薯条' },
    stray_dog: { id: 'stray_dog', name: '野狗馋虫', hp: 310, hpMult: 2.5, shield: 40, speed: 66, gold: 30, radius: 37, flying: false, isElite: true, isBoss: false, color: '#92400E', accent: '#F59E0B', weakness: '辣椒灼烧与包子阻挡', desc: '嗅觉灵敏，扑咬前排美食' },
    moth: { id: 'moth', name: '夜蛾斥候', hp: 84, hpMult: 0.7, shield: 0, speed: 84, gold: 18, radius: 26, flying: true, isElite: false, isBoss: false, color: '#6B21A8', accent: '#E879F9', weakness: '薯条与冰粉折射', desc: '被灯光吸引的夜间飞行小盗' },
    frog: { id: 'frog', name: '跳跳蛙', hp: 168, hpMult: 1.4, shield: 0, speed: 62, gold: 24, radius: 28, flying: false, isElite: false, isBoss: false, color: '#16A34A', accent: '#86EFAC', weakness: '奶茶减速防跳跃', desc: '一步三跳快速逼近夜宵餐盘' },
    crab_thief: { id: 'crab_thief', name: '偷食大闸蟹', hp: 390, hpMult: 3.2, shield: 140, speed: 36, gold: 38, radius: 38, flying: false, isElite: true, isBoss: false, color: '#B91C1C', accent: '#FCA5A5', weakness: '小龙虾破甲与生蚝激光', desc: '双钳硬壳，护盾极厚' },
    squirrel: { id: 'squirrel', name: '松鼠搬运工', hp: 120, hpMult: 1.0, shield: 0, speed: 88, gold: 26, radius: 28, flying: false, isElite: false, isBoss: false, color: '#B45309', accent: '#FDE68A', weakness: '披萨溅射与冰冻', desc: '抱走夜宵后逃跑速度极快' },
    weasel: { id: 'weasel', name: '黄鼠狼大盗', hp: 240, hpMult: 2.0, shield: 0, speed: 78, gold: 32, radius: 32, flying: false, isElite: false, isBoss: false, color: '#CA8A04', accent: '#FEF08A', weakness: '暴击刺客高伤秒杀', desc: '狡猾偷盗，行踪飘忽' },
    slime_oil: { id: 'slime_oil', name: '油垢怪', hp: 360, hpMult: 3.0, shield: 60, speed: 34, gold: 30, radius: 36, flying: false, isElite: true, isBoss: false, color: '#78350F', accent: '#FACC15', weakness: '辣椒火焰引燃油污', desc: '留下滑溜油渍的厨房顽垢' },
    seagull: { id: 'seagull', name: '海鸥掠夺者', hp: 132, hpMult: 1.1, shield: 0, speed: 86, gold: 26, radius: 29, flying: true, isElite: false, isBoss: false, color: '#475569', accent: '#FFFFFF', weakness: '薯条对空点杀', desc: '夜市空中霸王，专抢烤串' },
    centipede: { id: 'centipede', name: '铁甲蜈蚣', hp: 450, hpMult: 3.7, shield: 110, speed: 44, gold: 40, radius: 39, flying: false, isElite: true, isBoss: false, color: '#581C87', accent: '#F43F5E', weakness: '穿透激光与毒雾真伤', desc: '多节硬甲，普通物理攻击难撼动' },
    hamster_roll: { id: 'hamster_roll', name: '仓鼠滚球', hp: 260, hpMult: 2.2, shield: 50, speed: 74, gold: 32, radius: 33, flying: false, isElite: false, isBoss: false, color: '#D97706', accent: '#FED7AA', weakness: '冰淇淋冰冻打断滚动', desc: '团成球高速翻滚冲击防线' },
    boss_rat: { id: 'boss_rat', name: '偷吃大老鼠', hp: 2800, hpMult: 24, shield: 260, speed: 37, gold: 150, radius: 60, flying: false, isElite: true, isBoss: true, color: '#334155', accent: '#A855F7', fleeLine: '夜宵我还会回来的！', weakness: '大厨锅铲打断冲刺', desc: '第1章首领：50%血量狂暴+召唤小老鼠' },
    boss_cockroach: { id: 'boss_cockroach', name: '蟑螂大王', hp: 4600, hpMult: 38, shield: 480, speed: 32, gold: 200, radius: 62, flying: false, isElite: true, isBoss: true, color: '#4C1D95', accent: '#34D399', fleeLine: '哎呀好烫！', weakness: '怕辣椒灼烧（1.5倍真伤）', desc: '第2章首领：厚重护盾分阶段召唤蟑螂' },
    boss_cat: { id: 'boss_cat', name: '流浪猫女王', hp: 6200, hpMult: 42, shield: 320, speed: 47, gold: 260, radius: 60, flying: false, isElite: true, isBoss: true, color: '#4338CA', accent: '#F472B6', fleeLine: '小鱼干下次再拿！', weakness: '怕冰淇淋冰冻（1.4倍伤）', desc: '第3章首领：跳跃扑晕美食+召唤流浪猫' },
    boss_fly: { id: 'boss_fly', name: '苍蝇军团长', hp: 8000, hpMult: 44, shield: 300, speed: 43, gold: 320, radius: 60, flying: true, isElite: true, isBoss: true, color: '#1E293B', accent: '#6EE7B7', fleeLine: '空中撤退！', weakness: '怕薯条对空与披萨溅射', desc: '第4章首领：高空越过前排并召唤苍蝇群' },
    boss_raccoon: { id: 'boss_raccoon', name: '夜宵大盗浣熊', hp: 11000, hpMult: 45, shield: 700, speed: 38, gold: 450, radius: 63, flying: false, isElite: true, isBoss: true, color: '#1E1B4B', accent: '#38BDF8', fleeLine: '这顿夜宵太硬核了！', weakness: '全流派协同集火', desc: '第5章终极首领：偷取金币并高速轮番冲锋' },
    boss_dog: { id: 'boss_dog', name: '烧烤霸王犬', hp: 12500, hpMult: 48, shield: 760, speed: 40, gold: 520, radius: 63, flying: false, isElite: true, isBoss: true, color: '#92400E', accent: '#F59E0B', fleeLine: '烤串我先记账了！', weakness: '冰冻控场+破甲激光', desc: '第6章首领：狂暴扑咬并召唤野狗馋虫' },
    boss_seagull: { id: 'boss_seagull', name: '海鸥空中督军', hp: 14500, hpMult: 52, shield: 600, speed: 47, gold: 600, radius: 61, flying: true, isElite: true, isBoss: true, color: '#334155', accent: '#38BDF8', fleeLine: '海风呼唤我撤退！', weakness: '满星薯条与冰粉折射', desc: '第7章首领：高速俯冲并召唤海鸥夜蛾群' },
    boss_octopus: { id: 'boss_octopus', name: '深海章鱼大厨', hp: 16000, hpMult: 54, shield: 880, speed: 36, gold: 680, radius: 64, flying: false, isElite: true, isBoss: true, color: '#581C87', accent: '#C084FC', fleeLine: '墨汁掩护撤退！', weakness: '高暴击刺客与毒雾真伤', desc: '火锅宫殿前哨首领：喷吐墨汁降低攻速' },
    boss_gourmet_king: { id: 'boss_gourmet_king', name: '贪吃美食魔王', hp: 18000, hpMult: 60, shield: 1050, speed: 38, gold: 888, radius: 66, flying: false, isElite: true, isBoss: true, color: '#7F1D1D', accent: '#FACC15', fleeLine: '不可能！我的夜宵帝国！', weakness: '全流派满星神阵协同', desc: '第8章终极首领：全屏威压与召唤精锐军团' }
  };

  var ENEMY_CODEX_KEYS = [
    'rat', 'ant', 'cockroach', 'fly', 'cat', 'snail', 'spider', 'mosquito', 'beetle', 'bat', 'hedgehog', 'crow',
    'gecko', 'pigeon', 'stray_dog', 'moth', 'frog', 'crab_thief', 'squirrel', 'weasel', 'slime_oil', 'seagull', 'centipede', 'hamster_roll'
  ];
  var BOSS_CODEX_KEYS = [
    'boss_rat', 'boss_cockroach', 'boss_cat', 'boss_fly', 'boss_raccoon',
    'boss_dog', 'boss_seagull', 'boss_octopus', 'boss_gourmet_king'
  ];

  var CHAPTER1_LEVELS = [
    { id: 1, name: '第1关 冰箱初夜', hint: '守住5份夜宵=★★★，全丢光判负可复活', openSlots: 8, hpScale: 1.56, startGold: 60, tutorialMode: 'summon', roguelikeThreshold: 999, presetBoard: [{ slotIdx: 0, id: 'food_01', level: 1 }, { slotIdx: 3, id: 'food_02', level: 1 }], winText: '冰箱安全，夜宵完好！', failAdvice: '首召只需50金币！记得多召唤并合出2级美食哦', waves: [{ delay: 1.2, spawns: [{ type: 'rat', count: 5, interval: 0.88 }] }, { delay: 1.7, spawns: [{ type: 'rat', count: 7, interval: 0.62 }, { type: 'ant', count: 6, interval: 0.42 }] }, { delay: 1.8, spawns: [{ type: 'elite_rat', count: 3, interval: 0.95, cols: [0] }, { type: 'rat', count: 16, interval: 0.34 }, { type: 'ant', count: 13, interval: 0.32 }] }] },
    { id: 2, name: '第2关 合成之夜', hint: '合出2级火力翻倍，通关永久解锁2倍速', openSlots: 8, hpScale: 1.72, startGold: 60, tutorialMode: 'merge', roguelikeThreshold: 999, presetBoard: [{ slotIdx: 0, id: 'food_02', level: 1 }, { slotIdx: 1, id: 'food_02', level: 1 }], winText: '合成变大，火力全开！', failAdvice: '看到金圈提示时，点“一键合成”或拖拽合并！', waves: [{ delay: 1.1, spawns: [{ type: 'rat', count: 5, interval: 0.72 }] }, { delay: 1.6, spawns: [{ type: 'rat', count: 6, interval: 0.60 }, { type: 'ant', count: 7, interval: 0.38 }] }, { delay: 1.7, spawns: [{ type: 'cockroach', count: 2, interval: 1.05 }, { type: 'ant', count: 9, interval: 0.38 }, { type: 'rat', count: 6, interval: 0.52 }] }, { delay: 1.8, spawns: [{ type: 'elite_rat', count: 3, interval: 1.00, cols: [0] }, { type: 'rat', count: 8, interval: 0.48 }] }, { delay: 1.9, spawns: [{ type: 'elite_rat', count: 3, interval: 0.95 }, { type: 'cockroach', count: 2, interval: 1.00 }, { type: 'rat', count: 9, interval: 0.42 }] }] },
    { id: 3, name: '第3关 流派之夜', hint: '第2/4波后三选一强化，注意合成守住夜宵', openSlots: 8, hpScale: 1.92, startGold: 120, tutorialMode: 'roguelike', roguelikeThreshold: 999, winText: '流派成型，夜宵稳稳守住！', failAdvice: '第3关起敌人带甲变猛，合出2级以上破甲并用锅铲救场！', waves: [{ delay: 1.1, spawns: [{ type: 'rat', count: 5, interval: 0.64 }] }, { delay: 1.6, spawns: [{ type: 'ant', count: 9, interval: 0.38 }, { type: 'rat', count: 5, interval: 0.58 }] }, { delay: 1.7, spawns: [{ type: 'cockroach', count: 2, interval: 1.05 }, { type: 'rat', count: 7, interval: 0.48 }, { type: 'ant', count: 7, interval: 0.38 }] }, { delay: 1.8, spawns: [{ type: 'elite_rat', count: 2, interval: 0.95 }, { type: 'rat', count: 8, interval: 0.45 }] }, { delay: 1.9, spawns: [{ type: 'elite_rat', count: 3, interval: 0.90 }, { type: 'cockroach', count: 2, interval: 1.00 }, { type: 'ant', count: 10, interval: 0.36 }] }] },
    { id: 4, name: '第4关 蚂蚁排队', hint: '蚂蚁数量翻倍，快攻清群', openSlots: 8, hpScale: 2.15, startGold: 120, roguelikeThreshold: 25, winText: '蚂蚁大军全数退散！', failAdvice: '蚂蚁跑得快，优先合成高星薯条射手清理！', waves: [{ delay: 1.1, spawns: [{ type: 'ant', count: 9, interval: 0.36 }] }, { delay: 1.6, spawns: [{ type: 'ant', count: 10, interval: 0.35 }, { type: 'cockroach', count: 2, interval: 1.05 }] }, { delay: 1.7, spawns: [{ type: 'cockroach', count: 3, interval: 0.95 }, { type: 'ant', count: 12, interval: 0.35 }] }, { delay: 1.8, spawns: [{ type: 'elite_rat', count: 3, interval: 0.92 }, { type: 'rat', count: 6, interval: 0.50 }, { type: 'ant', count: 10, interval: 0.35 }] }, { delay: 1.9, spawns: [{ type: 'elite_rat', count: 4, interval: 0.85 }, { type: 'cockroach', count: 2, interval: 0.95 }, { type: 'ant', count: 13, interval: 0.34 }] }] },
    { id: 5, name: '第5关 奶酪争夺', hint: '精英老鼠带护盾，集中合成', openSlots: 8, hpScale: 2.30, startGold: 120, roguelikeThreshold: 25, winText: '护盾碎了一地，奶酪保住了！', failAdvice: '精英奶酪鼠护盾较厚，多合成高星汉堡队长破盾！', waves: [{ delay: 1.1, spawns: [{ type: 'rat', count: 5, interval: 0.62 }] }, { delay: 1.6, spawns: [{ type: 'elite_rat', count: 2, interval: 0.95 }, { type: 'rat', count: 5, interval: 0.56 }] }, { delay: 1.7, spawns: [{ type: 'ant', count: 9, interval: 0.36 }, { type: 'cockroach', count: 2, interval: 0.98 }, { type: 'rat', count: 5, interval: 0.54 }] }, { delay: 1.8, spawns: [{ type: 'elite_rat', count: 3, interval: 1.05 }, { type: 'rat', count: 6, interval: 0.52 }] }, { delay: 1.9, spawns: [{ type: 'elite_rat', count: 4, interval: 0.95 }, { type: 'ant', count: 9, interval: 0.36 }] }] },
    { id: 6, name: '第6关 鸡蛋托防线', hint: '双列集中进攻，注意补位', openSlots: 8, hpScale: 2.45, startGold: 120, roguelikeThreshold: 25, winText: '鸡蛋托完好无损！', failAdvice: '利用手动拖拽把主力移到敌军密集的列！', waves: [{ delay: 1.2, spawns: [{ type: 'rat', count: 6, interval: 0.56, cols: [0, 1] }] }, { delay: 1.8, spawns: [{ type: 'ant', count: 10, interval: 0.42, cols: [2, 3] }, { type: 'fly', count: 4, interval: 0.52 }] }, { delay: 1.9, spawns: [{ type: 'rat', count: 6, interval: 0.54, cols: [0, 3] }, { type: 'cockroach', count: 2, interval: 1.15, cols: [1, 2] }, { type: 'fly', count: 5, interval: 0.52 }] }, { delay: 2.0, spawns: [{ type: 'elite_rat', count: 3, interval: 1.00, cols: [0, 3] }, { type: 'fly', count: 8, interval: 0.42 }, { type: 'ant', count: 12, interval: 0.42 }] }, { delay: 2.1, spawns: [{ type: 'elite_rat', count: 4, interval: 0.85, cols: [1, 2] }, { type: 'fly', count: 8, interval: 0.42 }, { type: 'ant', count: 12, interval: 0.42 }] }] },
    { id: 7, name: '第7关 牛奶盒掩体', hint: '护盾蟑螂首次登场，注意破盾', openSlots: 8, hpScale: 2.62, startGold: 120, roguelikeThreshold: 25, winText: '牛奶盒防线稳如泰山！', failAdvice: '蟑螂兄弟护盾厚，凑齐“肥宅快乐餐”羁绊加攻速！', waves: [{ delay: 1.2, spawns: [{ type: 'rat', count: 6, interval: 0.64 }] }, { delay: 1.9, spawns: [{ type: 'cockroach', count: 2, interval: 1.35 }, { type: 'rat', count: 4, interval: 0.66 }] }, { delay: 2.0, spawns: [{ type: 'ant', count: 9, interval: 0.42 }, { type: 'cockroach', count: 2, interval: 1.35 }] }, { delay: 2.1, spawns: [{ type: 'cockroach', count: 3, interval: 1.15 }, { type: 'rat', count: 6, interval: 0.56 }] }, { delay: 2.3, spawns: [{ type: 'cockroach', count: 3, interval: 1.05 }, { type: 'elite_rat', count: 2, interval: 1.20 }] }] },
    { id: 8, name: '第8关 冷藏室夜战', hint: '苍蝇侦察兵飞跃包子，靠薯条对空', openSlots: 8, hpScale: 2.80, startGold: 120, roguelikeThreshold: 25, winText: '空中威胁全部清零！', failAdvice: '苍蝇会越过前排包子，保留高星薯条射手优先对空！', waves: [{ delay: 1.2, spawns: [{ type: 'fly', count: 4, interval: 0.66 }, { type: 'rat', count: 4, interval: 0.66 }] }, { delay: 1.9, spawns: [{ type: 'fly', count: 6, interval: 0.56 }, { type: 'ant', count: 6, interval: 0.42 }] }, { delay: 2.0, spawns: [{ type: 'cockroach', count: 2, interval: 1.20 }, { type: 'fly', count: 5, interval: 0.56 }] }, { delay: 2.1, spawns: [{ type: 'fly', count: 7, interval: 0.48 }, { type: 'rat', count: 6, interval: 0.56 }] }, { delay: 2.3, spawns: [{ type: 'elite_rat', count: 2, interval: 1.12 }, { type: 'fly', count: 7, interval: 0.46 }] }] },
    { id: 9, name: '第9关 冰箱门前', hint: '全军混合波次，首领即将抵达', openSlots: 8, hpScale: 2.94, startGold: 120, roguelikeThreshold: 25, winText: '门前清场完毕，迎战大老鼠！', failAdvice: '合理使用“大厨锅铲”拍晕敌群，留足高星单位！', waves: [{ delay: 1.2, spawns: [{ type: 'rat', count: 6, interval: 0.60 }, { type: 'fly', count: 4, interval: 0.66 }] }, { delay: 1.9, spawns: [{ type: 'cockroach', count: 3, interval: 1.05 }, { type: 'ant', count: 8, interval: 0.42 }] }, { delay: 2.0, spawns: [{ type: 'elite_rat', count: 2, interval: 1.12 }, { type: 'fly', count: 6, interval: 0.48 }] }, { delay: 2.1, spawns: [{ type: 'cockroach', count: 3, interval: 0.96 }, { type: 'rat', count: 8, interval: 0.48 }] }, { delay: 2.3, spawns: [{ type: 'elite_rat', count: 3, interval: 1.05 }, { type: 'fly', count: 6, interval: 0.45 }] }] },
    { id: 10, name: '第10关 偷吃大老鼠', hint: '首领战：击退偷吃大老鼠守住冰箱', openSlots: 8, hpScale: 3.05, startGold: 120, hasBoss: true, roguelikeThreshold: 25, winText: '第一章制霸！解锁辣椒/冰淇淋/披萨/寿司！', failAdvice: '首领蓄力冲刺时快用“大厨锅铲”打断！', waves: [{ delay: 1.3, spawns: [{ type: 'rat', count: 4, interval: 1.05 }, { type: 'ant', count: 2, interval: 1.10 }] }, { delay: 2.0, spawns: [{ type: 'cockroach', count: 2, interval: 1.35 }, { type: 'fly', count: 4, interval: 0.72 }] }, { delay: 2.1, spawns: [{ type: 'elite_rat', count: 2, interval: 1.25 }, { type: 'rat', count: 5, interval: 0.68 }] }, { delay: 2.2, spawns: [{ type: 'cockroach', count: 3, interval: 1.10 }, { type: 'fly', count: 5, interval: 0.56 }] }, { delay: 2.4, isBossWave: true, spawns: [{ type: 'boss_rat', count: 1, cols: [1] }, { type: 'rat', count: 6, interval: 0.80 }] }] }
  ];

  var STAGE2_TITLES = {
    11: '第11关 灶台开火', 12: '第12关 调料瓶阵地', 13: '第13关 案板争夺', 14: '第14关 蒸汽弥漫', 15: '第15关 油锅边缘',
    16: '第16关 铲子防线', 17: '第17关 深夜灶台', 18: '第18关 调料大作战', 19: '第19关 灶台决战前', 20: '第20关 蟑螂大王',
    21: '第21关 餐桌初战', 22: '第22关 台灯之下', 23: '第23关 碗碟阵地', 24: '第24关 筷子防线', 25: '第25关 桌布争夺',
    26: '第26关 夜宵拼盘', 27: '第27关 餐桌夜话', 28: '第28关 月光餐桌', 29: '第29关 餐桌决战前', 30: '第30关 流浪猫女王',
    31: '第31关 外卖柜前', 32: '第32关 取餐码之夜', 33: '第33关 楼道夜战', 34: '第34关 电动车旁', 35: '第35关 小区夜巡',
    36: '第36关 保温箱防线', 37: '第37关 月亮之下', 38: '第38关 柜门防线', 39: '第39关 夜战前夕', 40: '第40关 苍蝇军团长',
    41: '第41关 食堂开张', 42: '第42关 吧台守卫', 43: '第43关 菜单牌下', 44: '第44关 灯笼夜话', 45: '第45关 终极拼盘',
    46: '第46关 食堂后厨', 47: '第47关 凌晨两点', 48: '第48关 天亮之前', 49: '第49关 大盗预告', 50: '第50关 夜宵大盗',
    51: '第51关 炭火初燃', 52: '第52关 孜然香气', 53: '第53关 冰啤防线', 54: '第54关 油污突袭', 55: '第55关 烧烤夜市',
    56: '第56关 烤架守卫', 57: '第57关 深夜炭炉', 58: '第58关 滚球奇兵', 59: '第59关 霸王前夜', 60: '第60关 烧烤霸王犬',
    61: '第61关 霓虹初上', 62: '第62关 灯笼长街', 63: '第63关 传送迷阵', 64: '第64关 空中海鸥', 65: '第65关 夜市狂欢',
    66: '第66关 铁甲巡夜', 67: '第67关 霓虹急弯', 68: '第68关 蟹钳突围', 69: '第69关 督军降临', 70: '第70关 海鸥空中督军',
    71: '第71关 御膳红汤', 72: '第72关 椒麻秘境', 73: '第73关 冰火两仪', 74: '第74关 墨汁迷雾', 75: '第75关 章鱼大厨',
    76: '第76关 宫廷夜宴', 77: '第77关 黄金九宫', 78: '第78关 饕餮前哨', 79: '第79关 决战夜宵宫', 80: '第80关 贪吃美食魔王'
  };

  function buildLevels() {
    var all = [];
    for (var i = 0; i < CHAPTER1_LEVELS.length; i++) {
      var lv1 = Object.assign({ hpScale: 1.0 }, CHAPTER1_LEVELS[i], { chapter: 1 });
      all.push(lv1);
    }
    var chapterPools = {
      2: ['rat', 'cockroach', 'spider', 'beetle', 'ant'],
      3: ['cat', 'crow', 'cockroach', 'rat', 'spider'],
      4: ['fly', 'bat', 'hedgehog', 'mosquito', 'crow'],
      5: ['beetle', 'snail', 'cat', 'spider', 'bat', 'hedgehog', 'crow'],
      6: ['gecko', 'stray_dog', 'slime_oil', 'frog', 'squirrel', 'hamster_roll'],
      7: ['pigeon', 'moth', 'seagull', 'crab_thief', 'weasel', 'centipede'],
      8: ['stray_dog', 'crab_thief', 'slime_oil', 'centipede', 'hamster_roll', 'seagull']
    };
    var chapterWin = {
      2: '灶台守住，辣椒和铁锅立大功！',
      3: '餐桌安静，台灯依然温柔亮着！',
      4: '外卖柜守住，外卖夜宵安全到家！',
      5: '天亮啦！深夜食堂大获全胜！',
      6: '炭火不灭！烧烤摊夜宵完好无损！',
      7: '霓虹夜市全线告捷！海鸥退散！',
      8: '御膳火锅宫守卫成功！美食军团称霸深夜！'
    };
    var chapterAdvice = {
      2: '蟑螂和甲虫护甲厚，优先合成辣椒酱和寿司！',
      3: '流浪猫扑晕美食，配冰淇淋冰冻+奶茶减速！',
      4: '苍蝇蝙蝠群多，多合成薯条射手与披萨飞盘！',
      5: '终章全流派考验，多利用相邻套餐羁绊与大厨锅铲！',
      6: '烧烤摊野狗与油垢怪多，多用辣椒灼烧与冰冻打断！',
      7: '夜市海鸥与传送带提速，优先高星薯条与冰粉折射！',
      8: '火锅宫殿终极试炼，升级厨师天赋与满星美食协同作战！'
    };

    for (var id = 11; id <= 80; id++) {
      var ch = Math.ceil(id / 10);
      var sub = ((id - 1) % 10) + 1;
      var chCfg = CHAPTERS[ch - 1];
      var pool = chapterPools[ch];
      var isBoss = sub === 10 || id === 75;
      var bossTypeId = id === 75 ? 'boss_octopus' : chCfg.bossId;
      var waves = [];
      for (var w = 0; w < 5; w++) {
        var eA = pool[(id + w) % pool.length];
        var eB = pool[(id + w + 2) % pool.length];
        var spawns = [
          { type: eA, count: 4 + Math.floor(sub * 0.4) + w, interval: Math.max(0.42, Number(((0.95 - ch * 0.08) * 0.74).toFixed(2))) },
          { type: eB, count: 2 + Math.floor(w * 0.8), interval: 0.70 }
        ];
        if (isBoss && w === 4) {
          spawns.unshift({ type: bossTypeId, count: 1, cols: [1] });
        }
        waves.push({
          delay: w === 0 ? 1.5 : Number(Math.min(2.4, 1.8 + w * 0.15).toFixed(2)),
          isBossWave: isBoss && w === 4,
          spawns: spawns
        });
      }
      var smoothHpScale = Number((chCfg.hpScale * (0.76 + (sub - 1) * 0.042)).toFixed(2));
      all.push({
        id: id,
        chapter: ch,
        name: STAGE2_TITLES[id] || ('第' + id + '关'),
        hint: isBoss ? ('首领战：击退' + ENEMIES[bossTypeId].name) : (chCfg.shortName + '守卫 · 合成与羁绊配合'),
        openSlots: chCfg.openSlots,
        hpScale: smoothHpScale,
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
    var idx = Math.max(1, Math.min(80, levelId || 1)) - 1;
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
    { day: 1, label: '金币×120+券×2', shortVal: '×120+券×2', iconGroup: 'ui', iconKey: 'icon_reward_coins_s', type: 'coins', amount: 120, tickets: 2 },
    { day: 2, label: '寿司忍者(永久)', shortVal: '永久解锁', iconGroup: 'foods', iconKey: 'food_08', type: 'unlock_food', foodId: 'food_08', amount: 1 },
    { day: 3, label: '食材×12', shortVal: '×12', iconGroup: 'ui', iconKey: 'icon_reward_ingredients', type: 'ingredients', amount: 12 },
    { day: 4, label: '碎片×5', shortVal: '×5', iconGroup: 'ui', iconKey: 'icon_reward_shards', type: 'shards', amount: 5 },
    { day: 5, label: '金币×300', shortVal: '×300', iconGroup: 'ui', iconKey: 'icon_reward_coins_l', type: 'coins', amount: 300 },
    { day: 6, label: '召唤券×3', shortVal: '×3', iconGroup: 'ui', iconKey: 'icon_reward_ticket', type: 'tickets', amount: 3 },
    { day: 7, label: '黄金汉堡王皮肤', shortVal: '黄金皮肤', iconGroup: 'ui', iconKey: 'icon_reward_skin_burger', isGold: true, type: 'skin', skinId: 'golden_burger', amount: 1 }
  ];

  var HERO_UNLOCK_MILESTONES = [
    { level: 2, foodIds: ['food_05'] },
    { level: 4, foodIds: ['food_06'] },
    { level: 6, foodIds: ['food_07'] },
    { level: 9, foodIds: ['food_08'] },
    { level: 10, foodIds: ['food_05', 'food_06', 'food_07', 'food_08'] },
    { level: 20, foodIds: ['food_09', 'food_10', 'food_11'] },
    { level: 30, foodIds: ['food_13', 'food_14', 'food_15'] },
    { level: 40, foodIds: ['food_16', 'food_17', 'food_18'] }
  ];

  var DAILY_QUESTS = [
    { id: 'dq_win', title: '通关任意 1 关', stat: 'wins', target: 1, rewardCoins: 80, rewardLabel: '金币×80' },
    { id: 'dq_merge', title: '局内累计合成 8 次', stat: 'merges', target: 8, rewardIngredients: 6, rewardLabel: '食材×6' },
    { id: 'dq_prop_daily', title: '敲碎 5 个障碍或过每日挑战', stat: 'propsOrDaily', target: 5, rewardTickets: 1, rewardCoins: 120, rewardLabel: '券×1+120币' }
  ];
  var DAILY_QUEST_CHEST = { rewardShards: 3, rewardCoins: 150, rewardLabel: '碎片×3+150币' };

  var HOME_BG_THEMES = [
    { id: 'auto', name: '随章节联动', bgKey: null, particleColor: '#FEF08A' },
    { id: 'home_kitchen', name: '温馨深夜厨房', bgKey: 'home_kitchen', particleColor: '#FDE047' },
    { id: 'home_lobby_vip', name: '奢华主厨大厅', bgKey: 'home_lobby_vip', fallbackBg: 'home_kitchen', particleColor: '#FACC15' },
    { id: 'home_night_market', name: '霓虹夜市天台', bgKey: 'home_night_market', particleColor: '#38BDF8' },
    { id: 'home_hotpot_hall', name: '御膳红灯笼暖堂', bgKey: 'home_hotpot_hall', particleColor: '#FB923C' },
    { id: 'home_sakura_izakaya', name: '樱花深夜食堂', bgKey: 'home_sakura_izakaya', particleColor: '#F9A8D4' },
    { id: 'home_snow_oden', name: '雪夜暖炉关东煮屋', bgKey: 'home_snow_oden', particleColor: '#BAE6FD' }
  ];

  var RANDOM_CHEF_NAMES = [
    '深夜干饭王', '铁锅颠勺侠', '加辣不加葱', '脆皮炸鸡神', '珍珠奶茶控', '宵夜守护者',
    '锅气满级生', '蒜蓉烤生蚝', '芝士力量王', '冰镇西瓜君', '烤串十级手', '汤圆大将军',
    '黄金蛋炒饭', '爆浆小笼包', '夜宵不打烊', '饿货克星号', '灶台掌勺喵', '酸辣粉大师',
    '热干面骑士', '麻辣烫战神', '酥肉收割机', '甜筒魔法师', '炭火烧烤王', '御膳掌门人'
  ];

  var PRAISE_THEMES = [
    { id: 0, name: '金锅礼炮盛典', effectType: 'confetti_gold', accentColor: '#FACC15', subTag: '金锅礼炮齐鸣', template: '「{name}」锅铲一挥，宵夜安稳如山！' },
    { id: 1, name: '御膳龙凤呈祥', effectType: 'imperial_seal', accentColor: '#EF4444', subTag: '御膳玉玺钦点', template: '钦点「{name}」为今日御膳总厨！' },
    { id: 2, name: '霓虹夜市封神', effectType: 'neon_danmaku', accentColor: '#38BDF8', subTag: '夜市霓虹灯牌', template: '夜市传奇「{name}」，{mvp} 为你疯狂打Call！' },
    { id: 3, name: '流星许愿夜宴', effectType: 'meteor_star', accentColor: '#818CF8', subTag: '星光汇聚大名', template: '星光不负干饭人，「{name}」带队 {combo} 连击破敌！' },
    { id: 4, name: '烟花弹幕狂欢', effectType: 'firework_danmaku', accentColor: '#F472B6', subTag: '全场欢呼666', template: '全场高呼「{name}」威武！保住 {snacks}/5 份夜宵！' },
    { id: 5, name: '热辣暴走勋章', effectType: 'flame_pulse', accentColor: '#F97316', subTag: '炽焰火力勋章', template: '「{name}」火力全开，{mvp} 狂轰 {dmg} 伤害！' },
    { id: 6, name: '冰雪水晶加冕', effectType: 'frost_crown', accentColor: '#7DD3FC', subTag: '冰晶皇冠加冕', template: '冷静如冰，「{name}」零失误掌控全场节奏！' },
    { id: 7, name: '金币雨聚宝盆', effectType: 'coin_rain', accentColor: '#FBBF24', subTag: '聚宝盆金币雨', template: '招财大厨「{name}」，今晚小偷血本无归！' },
    { id: 8, name: '国潮醒狮贺岁', effectType: 'lion_confetti', accentColor: '#DC2626', subTag: '醒狮鼓点贺喜', template: '醒狮献瑞！恭贺「{name}」再下一城！' },
    { id: 9, name: '深夜食堂暖心奖状', effectType: 'warm_spotlight', accentColor: '#34D399', subTag: '厨娘比心奖状', template: '“辛苦啦，「{name}」大厨！热腾腾的夜宵归你啦~”' }
  ];

  var BGM_CATALOG = [
    { id: 'auto', name: '随章节自动切歌', tag: '智能推荐', category: 'auto' },
    { id: 'bgm_hype_wok_rock', name: '🔥 爆炒摇滚夜', tag: '142BPM 激情燃向', category: 'hype' },
    { id: 'bgm_hype_arcade_rush', name: '🔥 街机狂飙突击', tag: '148BPM 激情电音', category: 'hype' },
    { id: 'bgm_hype_guochao_drum', name: '🔥 国潮战鼓沸腾', tag: '132BPM 唢呐战鼓', category: 'hype' },
    { id: 'bgm_fun_snack_party', name: '🎉 夜宵派对摇摆', tag: '126BPM 欢乐放克', category: 'fun' },
    { id: 'bgm_fun_comedy_kitchen', name: '🎉 逗趣厨房交响', tag: '120BPM 卡通俏皮', category: 'fun' },
    { id: 'bgm_fun_bubble_pop', name: '🎉 泡泡糖果狂想', tag: '128BPM 甜酷气泡', category: 'fun' },
    { id: 'bgm_home', name: '深夜厨房序曲', tag: '首页默认', category: 'chill' },
    { id: 'bgm_ch1_fridge', name: '午夜冰箱轻爵士', tag: '第1章', category: 'chill' },
    { id: 'bgm_ch2_stove', name: '烈焰灶台进行曲', tag: '第2章', category: 'hype' },
    { id: 'bgm_ch3_table', name: '暖灯餐桌波萨诺瓦', tag: '第3章', category: 'chill' },
    { id: 'bgm_ch4_night', name: '外卖柜星夜漫步', tag: '第4章', category: 'chill' },
    { id: 'bgm_ch5_izakaya', name: '深夜食堂三味线', tag: '第5章', category: 'chill' },
    { id: 'bgm_ch6_bbq', name: '炭火烧烤摇滚夜', tag: '第6章', category: 'hype' },
    { id: 'bgm_ch7_market', name: '霓虹夜市国潮电音', tag: '第7章', category: 'fun' },
    { id: 'bgm_ch8_hotpot', name: '御膳火锅宫战鼓', tag: '第8章', category: 'hype' },
    { id: 'bgm_battle', name: '美食军团出击', tag: '通用战曲', category: 'hype' },
    { id: 'bgm_boss', name: '首领危机警报', tag: '首领战', category: 'hype' },
    { id: 'bgm_endless', name: '天台无尽守夜', tag: '无尽模式', category: 'chill' },
    { id: 'bgm_showcase_3d', name: '3D 赏析轻爵士', tag: '赏析台', category: 'chill' },
    { id: 'bgm_hotpot_lava', name: '沸腾火锅国潮曲', tag: '火锅/暴走', category: 'fun' }
  ];

  function getBgmDisplayName(trackId) {
    for (var bi = 0; bi < BGM_CATALOG.length; bi++) {
      if (BGM_CATALOG[bi].id === trackId) return BGM_CATALOG[bi].name;
    }
    return '深夜厨房序曲';
  }

  var CHEF_TIPS = [
    '优先把汉堡队长合到2级，输出直接翻倍！',
    '连续3次未出同款，第4次必出可合成同款！',
    '把主力拖到暴击或射程格，伤害能涨一大截！',
    '锅气攒满先别急，留到首领登场清屏超爽！',
    '汉堡+薯条+奶茶激活“肥宅套餐”，攻速+20%！',
    '集市看5次视频送免广快通券，零成本拿满！',
    '图鉴用食材升级，能永久提升全队暴击伤害！',
    '厨房天赋优先点“启动金”，开局多招1伙伴！',
    '第2天签到送永久“寿司忍者”，高暴切首领！',
    '苍蝇蚊子会飞过前排，记得留薯条对空！',
    '遇到Z字急弯，把辣椒酱放拐角能烧一整排！',
    '第7章有传送阵，记得把高输出放出口附近！',
    '三选一出“传说全员都要”，抓紧白嫖3张卡！',
    '拿到5★/15★/30★能在选关界面领星级礼盒！',
    '无尽每5波换场景和词缀，考验全流派阵容！',
    '点下方输出王横幅，能看每关谁输出最高！'
  ];

  var CAT_TIPS = [
    '喵呜~第10关偷吃大老鼠半血会狂暴，留着大厨锅铲打断它！',
    '第20关蟑螂大王护盾超厚，用辣椒酱灼烧能打1.5倍真伤哦！',
    '第30关流浪猫女王会扑晕美食，快用冰淇淋冻住她！',
    '第40关苍蝇军团长全队飞行，高星薯条和披萨飞盘是克星！',
    '第50关大盗浣熊会偷金币，寿司忍者暴击一刀教它做鼠！',
    '第60关烧烤霸王犬冲得很快，包子肉盾召唤小笼包能堵住它！',
    '第70关海鸥空中督军俯冲猛，冰粉精灵折射+减速超好用！',
    '第80关贪吃美食魔王护盾极厚，烤生蚝激光+臭豆腐毒雾破盾神速！',
    '乌鸦小偷刚出场会叼走15金币，击退后直接返还36金币稳赚不赔！',
    '油垢怪走过的地方很滑，千万别让它摸到我的小鱼干和夜宵！',
    '包子肉盾被打掉前召唤的小笼包，撞到怪物还会自爆击退呢！',
    '蛋糕公主站在十字中心，能给上下左右4个伙伴同时加攻加攻速！',
    '我才不是来偷吃的，我是在帮大厨试吃夜宵热不热乎~喵！',
    '点击首页左右金色箭头，就能抢先预览后面8大深夜美食圣地！'
  ];

  var IAP_SKUS = [
    { id: 'iap_first_6', title: '大厨破冰礼', priceCny: 6, limitPerAccount: 1, iconKey: 'icon_pack_starter', desc: '金币×800 + 食材×30 + 黄金皮肤碎片×10', enabled: false },
    { id: 'iap_adfree_forever', title: '终身免广特权卡', priceCny: 30, limitPerAccount: 1, iconKey: 'icon_pack_pass', desc: '永久免看激励视频直接领奖', enabled: false },
    { id: 'iap_month_18', title: '夜宵月卡', priceCny: 18, durationDays: 30, iconKey: 'icon_pack_pass', desc: '每日领取金币×200 + 快通券×1', enabled: false },
    { id: 'iap_pass_30', title: '深夜食堂战令', priceCny: 30, durationDays: 30, iconKey: 'icon_pack_pass', desc: '解锁进阶里程碑双倍食材与皮肤', enabled: false },
    { id: 'iap_fund_68', title: '守夜成长基金', priceCny: 68, limitPerAccount: 1, iconKey: 'icon_pack_starter', desc: '每通关10章领取海量金币与食材', enabled: false },
    { id: 'iap_daily_1', title: '每日特惠补给', priceCny: 1, dailyLimit: 1, iconKey: 'icon_pack_starter', desc: '每日领取金币×180 + 召唤券×2', enabled: false }
  ];

  var CHEF_TALENTS = [
    { id: 'talent_gold', name: '备餐启动金', iconKey: 'icon_talent_gold', maxLv: 5, baseCost: 150, stepCost: 120, desc: '每局初始金币 +20' },
    { id: 'talent_atk', name: '猛火颠勺术', iconKey: 'icon_talent_atk', maxLv: 5, baseCost: 200, stepCost: 150, desc: '全队美食攻击力 +4%' },
    { id: 'talent_slot', name: '灶台扩容术', iconKey: 'icon_talent_slot', maxLv: 2, baseCost: 450, stepCost: 450, desc: '开局阵地解锁格数 +1' }
  ];

  var ENDLESS_AFFIXES = [
    { id: 'affix_frenzy', name: '🔥 狂热灶火', desc: '敌人移速 +15%，全队攻速 +25%', enemySpeedBonus: 0.15, teamAspdBonus: 0.25 },
    { id: 'affix_greedy', name: '💰 黄金夜袭', desc: '敌人血量 +20%，击退金币 +40%', enemyHpBonus: 0.20, goldGainBonus: 0.40 },
    { id: 'affix_crit', name: '⚡ 精准切配', desc: '精英怪增多，全队暴击率 +15%', enemyHpBonus: 0.15, critChanceBonus: 0.15 }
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
    legendary: { label: '传说', color: '#FEF3C7', border: '#F59E0B', text: '#B45309' },
    prismatic: { label: '暴走进化', color: '#FDF4FF', border: '#E879F9', text: '#86198F' }
  };

  var CATEGORY_META = {
    spicy: { label: '辣味流', icon: '🌶️', iconKey: 'icon_cat_spicy', color: '#EF4444' },
    freeze: { label: '冰冻流', icon: '❄️', iconKey: 'icon_cat_frost', color: '#38BDF8' },
    crit: { label: '暴击流', icon: '⚡', iconKey: 'icon_cat_crit', color: '#F59E0B' },
    economy: { label: '经济流', icon: '💰', iconKey: 'icon_cat_econ', color: '#10B981' },
    general: { label: '通用流', icon: '🍳', iconKey: 'icon_talent_atk', color: '#8B5CF6' }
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
    { id: 'rg_gen_atk', category: 'general', archetype: 'flame', name: '加量不加价', desc: '全队攻击力 +20%', rarity: 'common', isAttackBuff: true, iconKey: 'icon_talent_atk', effect: { teamAtkBonus: 0.2 } },
    { id: 'rg_gen_aspd', category: 'general', archetype: 'crit', name: '极速出餐', desc: '全队攻击速度 +15%', rarity: 'common', isAttackBuff: true, iconKey: 'icon_cat_crit', effect: { teamAspdBonus: 0.15 } },
    { id: 'rg_gen_spatula', category: 'general', archetype: 'swarm', name: '铁锅神手', desc: '大厨锅铲冷却 -30%，并立即刷新冷却', rarity: 'rare', isAttackBuff: false, iconKey: 'icon_talent_slot', effect: { spatulaCdReduce: 0.3, resetSpatula: true } },
    { id: 'rg_gen_upgrade', category: 'general', archetype: 'crit', name: '主厨特调', desc: '随机 1 名场上美食免费升 1 级（最高5级）', rarity: 'legendary', isAttackBuff: false, iconKey: 'icon_dps_crown', effect: { freeUpgradeOne: true } },
    { id: 'rg_chili_wide', category: 'spicy', archetype: 'flame', name: '烈焰加宽', desc: '辣椒火焰柱宽度 +50%，喷火时间 +1.5秒', rarity: 'epic', isAttackBuff: true, requiresFood: 'food_05', effect: { flameWidthBonus: 0.5, flameDurBonus: 1.5 } },
    { id: 'rg_baozi_extra', category: 'general', archetype: 'swarm', name: '蒸笼加倍', desc: '包子肉盾每次多召唤 +1 个小笼包小弟', rarity: 'rare', isAttackBuff: false, requiresFood: 'food_04', iconKey: 'icon_reward_ingredients', effect: { extraMinions: 1 } },
    { id: 'rg_milktea_laser', category: 'freeze', archetype: 'frost', name: '高压奶茶光束', desc: '奶茶法师发射贯穿全列粗壮激光，伤害 +30%', rarity: 'epic', isAttackBuff: true, requiresFood: 'food_03', effect: { milkteaLaser: true, teamAtkBonus: 0.08 } },
    { id: 'rg_pizza_giant', category: 'crit', archetype: 'crit', name: '巨无霸飞盘', desc: '披萨飞盘体积 +45%，怪群弹跳次数 +3 次', rarity: 'legendary', isAttackBuff: true, requiresFood: 'food_07', effect: { pizzaSizeBonus: 0.45, pizzaBounceBonus: 3 } },
    { id: 'rg_flame_nova', category: 'spicy', archetype: 'flame', name: '烈焰爆燃', desc: '灼烧叠满3层触发范围爆燃伤害', rarity: 'legendary', isAttackBuff: true, requiresBurn: true, effect: { flameNova: true } },
    { id: 'rg_frost_shatter', category: 'freeze', archetype: 'frost', name: '碎冰暴击', desc: '对冰冻目标暴击伤害 +100%', rarity: 'epic', isAttackBuff: true, effect: { frostShatterBonus: 1.0 } },
    { id: 'rg_swarm_boom', category: 'general', archetype: 'swarm', name: '连环自爆', desc: '小笼包血量移速 +50%，阵亡强力击退并眩晕', rarity: 'epic', isAttackBuff: false, requiresFood: 'food_04', iconKey: 'icon_cat_spicy', effect: { minionBoostPct: 0.5, minionStunBonus: 0.6 } },
    { id: 'rg_crit_execute', category: 'crit', archetype: 'crit', name: '处决一击', desc: '暴击附带目标已损生命 6% 额外伤害', rarity: 'legendary', isAttackBuff: true, effect: { critExecutePct: 0.06 } },
    { id: 'rg_evo_fries_rain', category: 'crit', archetype: 'crit', name: '薯条分裂箭雨', desc: 'Lv.3+薯条额外齐射2发分裂薯条弹雨', rarity: 'prismatic', isEvoCard: true, isAttackBuff: true, requiresFood: 'food_02', requiresMinLevel: 3, iconKey: 'icon_cat_crit', effect: { evoFriesRain: true } },
    { id: 'rg_evo_milktea_nova', category: 'freeze', archetype: 'frost', name: '奶茶全屏冰爆', desc: 'Lv.3+奶茶每3击触发全屏霜冻冰爆', rarity: 'prismatic', isEvoCard: true, isAttackBuff: true, requiresFood: 'food_03', requiresMinLevel: 3, iconKey: 'icon_cat_frost', effect: { evoMilkteaNova: true } },
    { id: 'rg_evo_burger_whirl', category: 'general', archetype: 'flame', name: '汉堡旋风重拳', desc: 'Lv.3+汉堡普攻范围扩大并强力击退', rarity: 'prismatic', isEvoCard: true, isAttackBuff: true, requiresFood: 'food_01', requiresMinLevel: 3, iconKey: 'icon_talent_atk', effect: { evoBurgerWhirl: true } },
    { id: 'rg_evo_oyster_twin', category: 'crit', archetype: 'crit', name: '生蚝折射双光', desc: 'Lv.3+烤生蚝发射折射双激光+35%伤', rarity: 'prismatic', isEvoCard: true, isAttackBuff: true, requiresFood: 'food_18', requiresMinLevel: 3, iconKey: 'icon_cat_crit', effect: { evoOysterTwin: true } },
    { id: 'rg_evo_chili_sea', category: 'spicy', archetype: 'flame', name: '辣椒红油火海', desc: 'Lv.3+辣椒喷火额外铺开2片4.5s火海', rarity: 'prismatic', isEvoCard: true, isAttackBuff: true, requiresFood: 'food_05', requiresMinLevel: 3, iconKey: 'icon_cat_spicy', effect: { evoChiliSea: true } }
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

  var CloudConfig = {
    MODE: 'LOCAL_ONLY',        // 'LOCAL_ONLY' | 'WX_CLOUD' | 'HTTP_API'
    WX_CLOUD_ENV: 'midnight-snack', // 微信云开发环境 ID（启用 WX_CLOUD 时生效）
    WX_COLLECTION: 'player_saves',
    RANK_COLLECTION: 'night_snack_rank',
    API_BASE_URL: '',          // 通用后端接口根地址（启用 HTTP_API 时填写）
    SYNC_DEBOUNCE_MS: 15000,   // 本地存档变更后 15 秒合并防抖上传，省云写额度
    REQUEST_TIMEOUT_MS: 6000
  };

  var FOOD_SKIN_THEMES = [
    { id: 'default', name: '招牌原味', shortDesc: '招牌原味\n标准属性', desc: '基础标准属性', fxDesc: '原生子弹与音效', aspdBonus: 0, atkBonus: 0, critBonus: 0, critDmgBonus: 0, adCost: 0, shardCost: 0, iapPrice: 0, auraKey: null, accKey: null, tintColor: null, sfxKey: null, trailColor: null, color: '#F59E0B' },
    { id: 'neon', name: '霓虹夜市', shortDesc: '攻速+12%\n感电连击', desc: '攻速+12%，命中感电连击', fxDesc: '霓虹配饰 + 霓虹光环 + 电音弹道', aspdBonus: 0.12, chainShockPct: 0.25, adCost: 3, shardCost: 5, iapPrice: 6, auraKey: 'vfx_skin_aura_neon', accKey: 'acc_food_neon', tintColor: '#A855F7', sfxKey: 'sfx_skin_neon', trailColor: '#22D3EE', color: '#A855F7' },
    { id: 'frost', name: '极寒霜糖', shortDesc: '攻击+10%\n命中减速', desc: '攻击+10%，命中15%减速1.5s', fxDesc: '冰霜配饰 + 冰晶光环 + 霜晶音效', atkBonus: 0.10, slowPct: 0.15, slowDur: 1.5, adCost: 5, shardCost: 8, iapPrice: 12, auraKey: 'vfx_skin_aura_frost', accKey: 'acc_food_frost', tintColor: '#38BDF8', sfxKey: 'sfx_skin_frost', trailColor: '#38BDF8', color: '#0EA5E9' },
    { id: 'dragon', name: '国潮祥龙', shortDesc: '暴击+10%\n暴伤+25%', desc: '暴击率+10%，暴击伤害+25%', fxDesc: '祥龙配饰+金红龙焰+祥龙锣鼓', critBonus: 0.10, critDmgBonus: 0.25, adCost: 8, shardCost: 12, iapPrice: 18, auraKey: 'vfx_skin_aura_dragon', accKey: 'acc_food_dragon', tintColor: '#EF4444', sfxKey: 'sfx_skin_dragon', trailColor: '#F97316', color: '#EF4444' },
    { id: 'galaxy', name: '星河厨神', shortDesc: '攻击+18%\n星河爆裂', desc: '攻击+18%，每5击星河爆裂+锅气', fxDesc: '星河配饰 + 七彩星尘 + 星河竖琴', atkBonus: 0.18, galaxyBurstEvery: 5, galaxyWokHei: 3, adCost: 12, shardCost: 20, iapPrice: 30, auraKey: 'vfx_skin_aura_galaxy', accKey: 'acc_food_galaxy', tintColor: '#818CF8', sfxKey: 'sfx_skin_galaxy', trailColor: '#E879F9', color: '#6366F1' }
  ];
  var FOOD_SKIN_THEME_MAP = {};
  for (var fsi = 0; fsi < FOOD_SKIN_THEMES.length; fsi++) {
    FOOD_SKIN_THEME_MAP[FOOD_SKIN_THEMES[fsi].id] = FOOD_SKIN_THEMES[fsi];
  }

  var ENEMY_SKIN_THEMES = [
    { id: 'default', name: '街头馋鬼', shortDesc: '街头原味\n标准掉落', desc: '标准赏金掉落', fxDesc: '原生造型与音效', goldBonus: 0, adCost: 0, shardCost: 0, iapPrice: 0, hatKey: null, sfxKey: null, color: '#94A3B8' },
    { id: 'pirate', name: '海盗船长', shortDesc: '金币+15%\n海盗赏金', desc: '击退掉落金币 +15%', fxDesc: '海盗帽装扮 + 海盗哨币音', goldBonus: 0.15, adCost: 2, shardCost: 4, iapPrice: 6, hatKey: 'hat_pirate', sfxKey: 'sfx_eskin_pirate', color: '#F59E0B' },
    { id: 'ninja', name: '暗夜忍者', shortDesc: '金币+20%\n忍法烟雾', desc: '金币+20%，击飞忍法烟雾弹', fxDesc: '忍者头巾 + 忍雾音效', goldBonus: 0.20, smokeBomb: true, adCost: 4, shardCost: 6, iapPrice: 12, hatKey: 'hat_ninja', sfxKey: 'sfx_eskin_ninja', color: '#6366F1' },
    { id: 'wealth', name: '财神大盗', shortDesc: '金币+35%\n概率碎片', desc: '金币+35%，15%概率掉碎片', fxDesc: '财神官帽 + 洒币音效', goldBonus: 0.35, shardDropChance: 0.15, adCost: 7, shardCost: 10, iapPrice: 18, hatKey: 'hat_wealth', sfxKey: 'sfx_eskin_wealth', color: '#EF4444' },
    { id: 'mecha', name: '机甲大王', shortDesc: '金币+45%\n金属火花', desc: '金币+45%，受击金属火花', fxDesc: '机甲头盔 + 金属音效', goldBonus: 0.45, mechSparks: true, adCost: 10, shardCost: 16, iapPrice: 30, hatKey: 'hat_mecha', sfxKey: 'sfx_eskin_mecha', color: '#38BDF8' }
  ];
  var ENEMY_SKIN_THEME_MAP = {};
  for (var esi = 0; esi < ENEMY_SKIN_THEMES.length; esi++) {
    ENEMY_SKIN_THEME_MAP[ENEMY_SKIN_THEMES[esi].id] = ENEMY_SKIN_THEMES[esi];
  }

  var CULINARY_ROLES = [
    {
      id: 'staple_tank', name: '顶饱主食', tag: '卡位肉盾', badgeKey: 'badge_role_staple', color: '#F59E0B',
      rangeText: '近战前排 · 贴路卡位', positionTip: '前排贴路弯道盘',
      passiveName: '饱腹拦截', passiveShort: '贴路召唤血+25% 冷却-15%',
      passiveDesc: '布阵贴近路线时，召唤的小笼包/虾兵血量+25%、技能冷却-15%',
      members: ['food_04', 'food_13']
    },
    {
      id: 'wok_melee', name: '爆炒猛火', tag: '近战爆发', badgeKey: 'badge_role_wok', color: '#EF4444',
      rangeText: '近中爆发 · 贴脸猛攻', positionTip: '中前排火力弯道',
      passiveName: '锅气余温', passiveShort: '贴脸攒锅气+35% 暴击+8%',
      passiveDesc: '攻击贴脸范围敌人时，额外攒+35%锅气且贴脸暴击+8%',
      members: ['food_01', 'food_05', 'food_08', 'food_16']
    },
    {
      id: 'crispy_ranged', name: '脆爽狙击', tag: '超远输出', badgeKey: 'badge_role_crispy', color: '#38BDF8',
      rangeText: '超远射程 · 后排狙击', positionTip: '后排安全输出盘',
      passiveName: '香飘十里', passiveShort: '超远射程伤害+18%',
      passiveDesc: '命中超远射程敌人伤害+18%，擅长对空点杀与远程收割',
      members: ['food_02', 'food_07', 'food_09', 'food_10', 'food_12', 'food_14', 'food_15', 'food_18']
    },
    {
      id: 'flavor_support', name: '解腻特调', tag: '调味光环', badgeKey: 'badge_role_flavor', color: '#10B981',
      rangeText: '中程控场 · 团队增益', positionTip: '十字中心/中路控场',
      passiveName: '秘制入味', passiveShort: '减速冰冻易伤时长+15%',
      passiveDesc: '施加的减速/冰冻/易伤持续+15%；蛋糕公主放十字中心增益4邻格',
      members: ['food_03', 'food_06', 'food_11', 'food_17']
    }
  ];
  var CULINARY_ROLE_MAP = {};
  for (var cri = 0; cri < CULINARY_ROLES.length; cri++) {
    CULINARY_ROLE_MAP[CULINARY_ROLES[cri].id] = CULINARY_ROLES[cri];
  }

  var GUIDE_LINEUPS = [
    { name: '新手开荒·肥宅快乐阵', tag: '第1章推荐', color: '#F59E0B', foods: ['food_01', 'food_02', 'food_03', 'food_04'], desc: '汉堡薯条奶茶相邻触发+20%攻速，包子贴路召唤抗线' },
    { name: '冰火融化控制流', tag: '第2~4章主力', color: '#EC4899', foods: ['food_05', 'food_06', 'food_03', 'food_04'], desc: '冰淇淋+奶茶减速冻住怪群，辣椒触发150%融化真伤' },
    { name: '碳水防线贯通流', tag: '硬甲克星', color: '#FB923C', foods: ['food_04', 'food_09', 'food_10', 'food_11'], desc: '包子回血顶前排，饺子拉面穿透+1，蛋糕放中心全队增益' },
    { name: '深夜烧烤暴击流', tag: '后期爆发', color: '#EF4444', foods: ['food_13', 'food_15', 'food_18', 'food_08'], desc: '小龙虾破甲+羊肉串灼烧+生蚝激光贯穿，专秒高血首领' }
  ];

  var GUIDE_TIPS = [
    { icon: '🥚', title: '黄金彩蛋点破必爆', desc: '第2关起的赏金蛋盒可直接点击敲碎，必掉+80金币并解锁强力增益餐盘！' },
    { icon: '🎯', title: '4连召唤同款保底', desc: '连续3次召唤不出场上同款美食时，第4次必出可合成的同款伙伴！' },
    { icon: '🍳', title: '锅铲留着打断首领', desc: '首领50%血量狂暴或冲锋瞬间拍下大厨锅铲，可全屏拍退并眩晕打断！' },
    { icon: '🎂', title: '蛋糕公主十字站位', desc: '把蛋糕公主放在十字中心格，上下左右4个邻格伙伴同时获得攻速与攻击加成！' }
  ];

  var COLLECTOR_SKIN_IDS = {
    food_01: true,
    food_02: true,
    food_03: true,
    food_04: true,
    food_05: true,
    food_06: true,
    food_07: true,
    food_08: true,
    rat: true,
    elite_rat: true
  };

  function getSkinTierInfo(kind, id) {
    if (COLLECTOR_SKIN_IDS[id]) {
      return {
        tier: 'collector',
        badge: '👑 典藏重绘皮肤',
        color: '#F59E0B',
        desc: '全立绘独立重绘 + 专属特效音效'
      };
    }
    return {
      tier: 'fun',
      badge: '🎩 多部件装扮',
      color: '#38BDF8',
      desc: kind === 'enemy' ? '专属主题头饰 + 主题染色与赏金音效' : '多部件配饰装扮 + 主题染色与专属音效'
    };
  }

  var GACHA_CONFIG = {
    singleCoinCost: 150,
    multiCoinCost: 680,
    multiCount: 5,
    pityLimit: 5,
    dailyFreeLimit: 1,
    dailyAdLimit: 5,
    duplicateSkinShards: 10,
    rates: [
      { id: 'skin', label: '完整未拥有皮肤', pct: 16, capsule: 'gold' },
      { id: 'shards', label: '皮肤碎片礼盒(+3~6)', pct: 44, capsule: 'purple' },
      { id: 'growth', label: '厨神育成包(+4食材+80币)', pct: 25, capsule: 'purple' },
      { id: 'ticket', label: '战备券包(+1召唤券+1试穿券)', pct: 15, capsule: 'purple' }
    ]
  };

  return {
    APP_VERSION: APP_VERSION,
    GACHA_CONFIG: GACHA_CONFIG,
    CANVAS: CANVAS,
    COLLECTOR_SKIN_IDS: COLLECTOR_SKIN_IDS,
    getSkinTierInfo: getSkinTierInfo,
    GRID: GRID,
    LAYOUT: LAYOUT,
    MonetizationConfig: MonetizationConfig,
    CloudConfig: CloudConfig,
    AssetManifest: AssetManifest,
    AvailableExternalAssets: AvailableExternalAssets,
    FOOD_SKIN_THEMES: FOOD_SKIN_THEMES,
    FOOD_SKIN_THEME_MAP: FOOD_SKIN_THEME_MAP,
    ENEMY_SKIN_THEMES: ENEMY_SKIN_THEMES,
    ENEMY_SKIN_THEME_MAP: ENEMY_SKIN_THEME_MAP,
    CULINARY_ROLES: CULINARY_ROLES,
    CULINARY_ROLE_MAP: CULINARY_ROLE_MAP,
    GUIDE_LINEUPS: GUIDE_LINEUPS,
    GUIDE_TIPS: GUIDE_TIPS,
    CHAPTER_TERRAIN: CHAPTER_TERRAIN,
    CHAPTER_STAGE_VISUALS: CHAPTER_STAGE_VISUALS,
    LEVEL_ROUTE_LIBRARY: LEVEL_ROUTE_LIBRARY,
    LevelBgManifest: LevelBgManifest,
    HOME_BG_THEMES: HOME_BG_THEMES,
    RANDOM_CHEF_NAMES: RANDOM_CHEF_NAMES,
    PRAISE_THEMES: PRAISE_THEMES,
    getLevelTerrainVariant: getLevelTerrainVariant,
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
    CHEF_TALENTS: CHEF_TALENTS,
    ENDLESS_AFFIXES: ENDLESS_AFFIXES,
    SIGNIN_REWARDS: SIGNIN_REWARDS,
    HERO_UNLOCK_MILESTONES: HERO_UNLOCK_MILESTONES,
    DAILY_QUESTS: DAILY_QUESTS,
    DAILY_QUEST_CHEST: DAILY_QUEST_CHEST,
    BGM_CATALOG: BGM_CATALOG,
    getBgmDisplayName: getBgmDisplayName,
    CHEF_TIPS: CHEF_TIPS,
    CAT_TIPS: CAT_TIPS,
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
