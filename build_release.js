'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = __dirname;
var DIST_DIR = path.join(ROOT, 'dist');
var FIRST_PKG_LIMIT = 2356 * 1024; // 2.30 MB strict first-package red line
var TOTAL_PKG_LIMIT = 28 * 1024 * 1024; // 28 MB strict total-package red line (< 30MB WeChat limit)
var IMG_EXT_RE = /\.(png|jpg|jpeg|webp)$/i;

function rmDirSync(dirPath) {
  if (!fs.existsSync(dirPath)) return;
  fs.readdirSync(dirPath).forEach(function (entry) {
    var full = path.join(dirPath, entry);
    if (fs.statSync(full).isDirectory()) rmDirSync(full);
    else fs.unlinkSync(full);
  });
  fs.rmdirSync(dirPath);
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function scanAndSyncAssets() {
  var cfgPath = path.join(ROOT, 'js/config.js');
  delete require.cache[require.resolve(cfgPath)];
  var cfg = require(cfgPath);
  var manifest = cfg.AssetManifest || { bg: {}, foods: {}, enemies: {} };
  var avail = {};
  var foundFiles = [];

  ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'skins'].forEach(function (group) {
    var dir = path.join(ROOT, 'assets', group);
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(function (file) {
      if (!IMG_EXT_RE.test(file)) return;
      var abs = path.join(dir, file);
      var size = fs.statSync(abs).size;
      var base = file.replace(IMG_EXT_RE, '');
      var rel = 'assets/' + group + '/' + file;
      if (manifest[group] && Object.prototype.hasOwnProperty.call(manifest[group], base)) {
        manifest[group][base] = rel;
        avail[group + ':' + base] = rel;
        foundFiles.push({ group: group, key: base, rel: rel, size: size });
        if (size > 500 * 1024) {
          console.warn('[assets] WARNING: ' + rel + ' is ' + (size / 1024).toFixed(1) + ' KB (>500 KB), consider compressing.');
        }
      } else if (group === 'bg' && /^bg_lv\d{2}$/.test(base) && cfg.LevelBgManifest && Object.prototype.hasOwnProperty.call(cfg.LevelBgManifest, base)) {
        cfg.LevelBgManifest[base] = rel;
        avail['bg:' + base] = rel;
        foundFiles.push({ group: 'bg', key: base, rel: rel, size: size });
      } else if (group === 'foods' && manifest.foodEvolutions && Object.prototype.hasOwnProperty.call(manifest.foodEvolutions, base)) {
        manifest.foodEvolutions[base] = rel;
        avail['foodEvolutions:' + base] = rel;
        foundFiles.push({ group: 'foodEvolutions', key: base, rel: rel, size: size });
        if (size > 500 * 1024) {
          console.warn('[assets] WARNING: ' + rel + ' is ' + (size / 1024).toFixed(1) + ' KB (>500 KB), consider compressing.');
        }
      }
    });
  });

  var rawCfg = fs.readFileSync(cfgPath, 'utf8');
  var availRegex = /var AvailableExternalAssets = \{[\s\S]*?\};/;
  var availBlock = 'var AvailableExternalAssets = ' + JSON.stringify(avail, null, 2).replace(/\n/g, '\n  ') + ';';
  if (availRegex.test(rawCfg)) {
    rawCfg = rawCfg.replace(availRegex, availBlock);
    fs.writeFileSync(cfgPath, rawCfg, 'utf8');
  }
  console.log('[assets] Synced ' + foundFiles.length + ' external image(s) into js/config.js (missing assets fall back to vector art, 0x 404).');
  return foundFiles;
}

function copyNonMdAssets(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return 0;
  var copied = 0;
  fs.readdirSync(srcDir).forEach(function (entry) {
    var srcFull = path.join(srcDir, entry);
    var destFull = path.join(destDir, entry);
    var stat = fs.statSync(srcFull);
    if (stat.isDirectory()) {
      copied += copyNonMdAssets(srcFull, destFull);
    } else if (!/\.md$/i.test(entry)) {
      ensureDir(path.dirname(destFull));
      fs.copyFileSync(srcFull, destFull);
      copied++;
    }
  });
  return copied;
}

function calcDirStats(dirPath, excludeSubpkg) {
  var totalBytes = 0;
  var fileCount = 0;
  function walk(d) {
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).forEach(function (entry) {
      var full = path.join(d, entry);
      if (excludeSubpkg && full.indexOf(path.join(dirPath, 'subpackages')) === 0) return;
      var st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else { totalBytes += st.size; fileCount++; }
    });
  }
  walk(dirPath);
  return { fileCount: fileCount, totalBytes: totalBytes };
}

function splitDualSubpackages(outDir) {
  var moved = {};
  var subAudio = {};

  function moveFile(relFrom, subName) {
    var src = path.join(outDir, relFrom);
    if (!fs.existsSync(src)) return;
    var relSub = 'subpackages/' + subName + '/' + relFrom;
    var dest = path.join(outDir, relSub);
    ensureDir(path.dirname(dest));
    fs.renameSync(src, dest);
    moved[relFrom] = relSub;
  }

  // 1. subpackages/hero_evo: all *_lv[2-5].png evolution sprites + late foods & late projectiles
  var foodsDir = path.join(outDir, 'assets/foods');
  if (fs.existsSync(foodsDir)) {
    fs.readdirSync(foodsDir).forEach(function (f) {
      if (/_lv[2-5]\.png$/i.test(f) || /^food_0[5-9]\.png$/i.test(f) || /^food_1[0-8]\.png$/i.test(f) || f === 'minion_shrimp.png' || f === 'minion_brazier.png') {
        moveFile('assets/foods/' + f, 'hero_evo');
      }
    });
  }
  [
    'proj_claw_snap.png', 'proj_dumpling_twin.png', 'proj_flame_wave.png', 'proj_ice_nova.png',
    'proj_ice_shard.png', 'proj_noodle_boom.png', 'proj_noodle_whip.png', 'proj_oyster_beam.png',
    'proj_pizza_disc.png', 'proj_skewer_flame.png', 'proj_sushi_slash.png', 'proj_tofu_cloud.png',
    'vfx_poison_bubble.png', 'vfx_fire_trail.png',
    'vfx_skin_aura_neon.png', 'vfx_skin_aura_frost.png', 'vfx_skin_aura_dragon.png', 'vfx_skin_aura_galaxy.png'
  ].forEach(function (f) { moveFile('assets/vfx/' + f, 'hero_evo'); });

  var skinsDir = path.join(outDir, 'assets/skins');
  if (fs.existsSync(skinsDir)) {
    fs.readdirSync(skinsDir).forEach(function (f) {
      if (IMG_EXT_RE.test(f)) moveFile('assets/skins/' + f, 'hero_evo');
    });
  }

  [
    'sfx_skin_neon.mp3', 'sfx_skin_frost.mp3', 'sfx_skin_dragon.mp3', 'sfx_skin_galaxy.mp3', 'sfx_skin_equip.mp3',
    'sfx_eskin_pirate.mp3', 'sfx_eskin_ninja.mp3', 'sfx_eskin_wealth.mp3', 'sfx_eskin_mecha.mp3', 'sfx_prop_break.mp3'
  ].forEach(function (f) {
    var relFrom = 'assets/audio/' + f;
    if (fs.existsSync(path.join(outDir, relFrom))) {
      moveFile(relFrom, 'hero_evo');
      subAudio[f.replace(/\.mp3$/i, '')] = 'subpackages/hero_evo/' + relFrom;
    }
  });

  // 2. subpackages/assets_bg: home themes, endless & tavern subpage backgrounds
  //    subpackages/bg_ch1..bg_ch8: per-level backgrounds bg_lv02..bg_lv80 (bg_lv01.jpg stays in first-pkg for instant Lv1/Home)
  var bgSubpkgsUsed = {};
  var bgDir = path.join(outDir, 'assets/bg');
  if (fs.existsSync(bgDir)) {
    fs.readdirSync(bgDir).forEach(function (f) {
      var lvMatch = /^bg_lv(\d{2})\./i.exec(f);
      if (lvMatch) {
        var lvNum = parseInt(lvMatch[1], 10);
        if (lvNum === 1) return; // keep bg_lv01.jpg in first-pkg for instant cold start
        var chNum = Math.max(1, Math.min(8, Math.ceil(lvNum / 10)));
        var subName = 'bg_ch' + chNum;
        moveFile('assets/bg/' + f, subName);
        bgSubpkgsUsed[subName] = true;
      } else {
        moveFile('assets/bg/' + f, 'assets_bg');
      }
    });
  }
  Object.keys(bgSubpkgsUsed).forEach(function (sn) {
    var sDir = path.join(outDir, 'subpackages', sn);
    ensureDir(sDir);
    fs.writeFileSync(path.join(sDir, 'game.js'), "'use strict';\n", 'utf8');
  });

  // 3. subpackages/chapter_expand: expanded enemies/props/ui/audio

  var expEnemies = [
    'boss_rat.png',
    'cat.png', 'snail.png', 'spider.png', 'mosquito.png', 'beetle.png', 'bat.png', 'hedgehog.png', 'crow.png',
    'gecko.png', 'pigeon.png', 'stray_dog.png', 'moth.png', 'frog.png', 'crab_thief.png',
    'squirrel.png', 'weasel.png', 'slime_oil.png', 'seagull.png', 'centipede.png', 'hamster_roll.png',
    'boss_cockroach.png', 'boss_cat.png',
    'boss_fly.png', 'boss_raccoon.png', 'boss_dog.png', 'boss_seagull.png', 'boss_octopus.png', 'boss_gourmet_king.png'
  ];
  expEnemies.forEach(function (f) { moveFile('assets/enemies/' + f, 'chapter_expand'); });

  var expProps = [
    'prop_milk.png', 'prop_egg.png',
    'prop_pot.png', 'prop_bowl.png', 'road_tex_stove.png',
    'prop_cake_box.png', 'prop_cheese_block.png', 'prop_cutting_board.png', 'prop_ramen_pot.png',
    'prop_soda_pack.png', 'prop_soy_jug.png', 'tile_frost_pad.png', 'tile_spice_pad.png',
    'prop_bbq_grill.png', 'prop_beer_crate.png', 'prop_hotpot_cauldron.png', 'prop_ice_cooler.png',
    'prop_lantern_post.png', 'prop_spice_rack.png', 'prop_locker.png', 'prop_barrel.png',
    'tile_conveyor.png', 'tile_oil_slick.png', 'tile_teleport_a.png', 'tile_teleport_b.png',
    'slot_buff_crit.png', 'slot_buff_range.png', 'road_tex_market.png', 'road_tex_izakaya.png'
  ];
  expProps.forEach(function (f) { moveFile('assets/props/' + f, 'chapter_expand'); });
  moveFile('assets/props/prop_breakable_egg.png', 'chapter_expand');

  [
    'ui_decor_curtain.png', 'ui_decor_lamp.png', 'ui_decor_magnet.png', 'ui_decor_wall.png',
    'ui_daily_menu_board.png', 'ui_rank_gold.png', 'ui_rank_silver.png', 'ui_rank_bronze.png',
    'ui_ch_preview_2.png', 'ui_ch_preview_3.png', 'ui_ch_preview_4.png', 'ui_ch_preview_5.png',
    'ui_ch_preview_6.png', 'ui_ch_preview_7.png', 'ui_ch_preview_8.png',
    'ui_chest_bronze.png', 'ui_chest_silver.png', 'ui_chest_gold.png',
    'ui_card_level_open.png', 'ui_card_level_boss.png', 'ui_card_level_lock.png',
    'ui_card_common_wood.png', 'ui_card_epic_wood.png', 'ui_card_legend_wood.png',
    'ui_card_elem_spicy.png', 'ui_card_elem_freeze.png', 'ui_card_elem_crit.png',
    'ui_card_elem_economy.png', 'ui_card_elem_general.png',
    'ui_gacha_machine.png', 'ui_gacha_capsule_gold.png', 'ui_gacha_capsule_purple.png',
    'icon_pack_starter.png', 'icon_pack_pass.png',
    'ui_stamp_victory.png', 'ui_stamp_defeat.png', 'ui_boss_alert_frame.png', 'ui_card_legendary_frame.png',
    'wood_shelf.jpg', 'ui_bgm_bar_frame.png', 'ui_dps_level_tag.png',
    'ui_reward_slot_normal.png', 'ui_reward_slot_gold.png', 'ui_wardrobe_stage.png',
    'ui_guide_header.png', 'badge_role_staple.png', 'badge_role_wok.png', 'badge_role_crispy.png', 'badge_role_flavor.png',
    'ui_mascot_cushion.png', 'greedy_cat.png',
    'ui_3d_turntable.png', 'ui_dps_podium.png', 'ui_bounty_wanted_card.png',
    'ui_tutorial_hand.png', 'ui_praise_ribbon.png', 'icon_home_theme.png',
    'ui_panel_scroll.png', 'icon_cat_econ.png', 'icon_cat_spicy.png', 'icon_cat_frost.png', 'icon_cat_crit.png',
    'icon_reward_coins_s.png', 'icon_reward_coins_l.png', 'icon_reward_ticket.png',
    'icon_reward_ingredients.png', 'icon_reward_shards.png', 'icon_reward_skin_burger.png', 'icon_reward_title_badge.png',
    'chef_girl_cheer.png', 'chef_girl_happy.png', 'chef_girl_shock.png',
    'icon_talent_atk.png', 'icon_talent_gold.png', 'icon_talent_slot.png',
    'icon_adfree_ticket.png', 'bowl_base.png', 'icon_tip_bulb.png',
    'chef_spatula.png', 'icon_wokhei.png', 'wave_bar_frame.png',
    'icon_boss_crown.png', 'icon_enemy_head.png', 'icon_wave_flag.png'
  ].forEach(function (f) { moveFile('assets/ui/' + f, 'chapter_expand'); });

  [
    'vfx_enemy_ink.png', 'vfx_enemy_web.png', 'vfx_slime_trail.png', 'vfx_coin_glow.png', 'vfx_debris_shards.png',
    'vfx_ko_flash.png', 'vfx_boss_aura.png', 'vfx_enemy_shockwave.png', 'vfx_upgrade_arrow.png', 'vfx_chest_open_glow.png',
    'vfx_shop_burst.png', 'vfx_coin_shower.png', 'vfx_enemy_bite.png', 'vfx_heal_heart.png',
    'proj_punch_wave.png', 'proj_durian_bomb.png', 'proj_boba_pearl.png', 'proj_fry_arrow.png',
    'vfx_spatula_slam.png', 'vfx_wokhei_aura.png', 'vfx_crit_burst.png', 'vfx_lightning_arc.png',
    'vfx_hit_element.png', 'vfx_synergy_link.png', 'vfx_merge_ring.png', 'vfx_hit_shield.png',
    'vfx_hit_spark.png', 'vfx_status_dizzy.png', 'vfx_punch_wind.png', 'vfx_steal_sweat.png',
    'vfx_walk_dust.png', 'vfx_fly_feather.png'
  ].forEach(function (f) {
    moveFile('assets/vfx/' + f, 'chapter_expand');
  });

  ['snack_crayfish.png', 'snack_hotpot.png', 'snack_ramen.png', 'snack_skewer.png'].forEach(function (f) {
    moveFile('assets/snacks/' + f, 'chapter_expand');
  });

  var expAudio = [
    'bgm_home.mp3', 'bgm_battle.mp3', 'bgm_boss.mp3', 'bgm_ch1_fridge.mp3', 'bgm_ch2_stove.mp3', 'bgm_ch3_table.mp3',
    'bgm_ch4_night.mp3', 'bgm_ch5_izakaya.mp3', 'bgm_ch6_bbq.mp3', 'bgm_ch7_market.mp3', 'bgm_ch8_hotpot.mp3', 'bgm_endless.mp3',
    'bgm_showcase_3d.mp3', 'bgm_hotpot_lava.mp3',
    'bgm_hype_wok_rock.mp3', 'bgm_hype_arcade_rush.mp3', 'bgm_hype_guochao_drum.mp3',
    'bgm_fun_snack_party.mp3', 'bgm_fun_comedy_kitchen.mp3', 'bgm_fun_bubble_pop.mp3',
    'sfx_claw_snap.mp3', 'sfx_sizzle_grill.mp3', 'sfx_skewer_whoosh.mp3', 'sfx_bubble_poison.mp3',
    'sfx_laser_charge.mp3', 'sfx_frog_boing.mp3', 'sfx_oil_splash.mp3', 'sfx_shield_clang.mp3',
    'sfx_portal_warp.mp3', 'sfx_flame_roar.mp3', 'sfx_ice_chime.mp3', 'sfx_pizza_spin.mp3',
    'sfx_blade_slash.mp3', 'sfx_evolve_tier.mp3', 'sfx_combo_tier.mp3', 'sfx_synergy_boom.mp3',
    'sfx_firework_pop.mp3', 'sfx_victory_fanfare.mp3', 'sfx_star_pop.mp3',
    'sfx_coin_scatter.mp3', 'sfx_coin_converge.mp3', 'sfx_slowmo_ko.mp3', 'sfx_debris_shatter.mp3',
    'sfx_boss_roar.mp3', 'sfx_enemy_pounce.mp3', 'sfx_enemy_web_spit.mp3',
    'sfx_model_rotate.mp3', 'sfx_model_zoom.mp3', 'sfx_broth_bubble.mp3', 'sfx_share_snap.mp3',
    'sfx_gacha_spin.mp3', 'sfx_gacha_jackpot.mp3', 'sfx_card_element.mp3',
    'sfx_name_engrave.mp3', 'sfx_praise_fanfare.mp3', 'sfx_tutorial_ding.mp3'
  ];
  expAudio.forEach(function (f) {
    var relFrom = 'assets/audio/' + f;
    if (fs.existsSync(path.join(outDir, relFrom))) {
      moveFile(relFrom, 'chapter_expand');
      subAudio[f.replace(/\.mp3$/i, '')] = 'subpackages/chapter_expand/' + relFrom;
    }
  });

  ['hero_evo', 'chapter_expand', 'assets_bg'].forEach(function (subName) {
    var subDir = path.join(outDir, 'subpackages', subName);
    ensureDir(subDir);
    fs.writeFileSync(path.join(subDir, 'game.js'), "'use strict';\n", 'utf8');
  });

  var cfgPath = path.join(outDir, 'js/config.js');
  var cfgText = fs.readFileSync(cfgPath, 'utf8');
  Object.keys(moved).forEach(function (oldPath) {
    cfgText = cfgText.split(oldPath).join(moved[oldPath]);
  });
  cfgText = cfgText.replace('CloudConfig: CloudConfig,', 'CloudConfig: CloudConfig,\n    SubpackageAudio: ' + JSON.stringify(subAudio) + ',');
  fs.writeFileSync(cfgPath, cfgText, 'utf8');

  var gjPath = path.join(outDir, 'game.json');
  var gj = JSON.parse(fs.readFileSync(gjPath, 'utf8'));
  gj.subpackages = [
    { name: 'hero_evo', root: 'subpackages/hero_evo/' },
    { name: 'chapter_expand', root: 'subpackages/chapter_expand/' },
    { name: 'assets_bg', root: 'subpackages/assets_bg/' }
  ];
  Object.keys(bgSubpkgsUsed).sort().forEach(function (sn) {
    gj.subpackages.push({ name: sn, root: 'subpackages/' + sn + '/' });
  });
  fs.writeFileSync(gjPath, JSON.stringify(gj, null, 2) + '\n', 'utf8');
}

function buildTarget(targetName, platformConst, projectConfigFile) {
  var outDir = path.join(DIST_DIR, targetName);
  rmDirSync(outDir);
  ensureDir(outDir);
  ensureDir(path.join(outDir, 'js'));

  fs.copyFileSync(path.join(ROOT, 'game.js'), path.join(outDir, 'game.js'));
  copyNonMdAssets(path.join(ROOT, 'assets'), path.join(outDir, 'assets'));

  var gameJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'game.json'), 'utf8'));
  gameJson.subpackages = [];
  fs.writeFileSync(path.join(outDir, 'game.json'), JSON.stringify(gameJson, null, 2) + '\n', 'utf8');
  fs.copyFileSync(path.join(ROOT, projectConfigFile), path.join(outDir, projectConfigFile));

  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (file) {
    if (!/\.js$/i.test(file)) return;
    var content = fs.readFileSync(path.join(ROOT, 'js', file), 'utf8');
    if (file === 'config.js') {
      content = content.replace("PLATFORM: 'AUTO'", "PLATFORM: '" + platformConst + "'");
    }
    if (file === 'main.js') {
      content = content.replace(/\/\* DEBUG_STRIP_START \*\/[\s\S]*?\/\* DEBUG_STRIP_END \*\//g, '');
    }
    fs.writeFileSync(path.join(outDir, 'js', file), content, 'utf8');
  });

  splitDualSubpackages(outDir);

  // Strip unused IAP-only preview/pack assets physically when ENABLE_IAP is false
  var distCfgPath = path.join(outDir, 'js/config.js');
  var distCfgText = fs.readFileSync(distCfgPath, 'utf8');
  if (distCfgText.indexOf('ENABLE_IAP: false') !== -1) {
    var stripList = [
      { rel: 'assets/bg/home_lobby_vip.jpg', key: 'bg:home_lobby_vip' },
      { rel: 'assets/ui/icon_pack_pass.png', key: 'ui:icon_pack_pass' },
      { rel: 'assets/ui/icon_pack_starter.png', key: 'ui:icon_pack_starter' },
      { rel: 'assets/ui/icon_top_gem.png', key: 'ui:icon_top_gem' }
    ];
    stripList.forEach(function (it) {
      [
        path.join(outDir, it.rel),
        path.join(outDir, 'subpackages/hero_evo', it.rel),
        path.join(outDir, 'subpackages/chapter_expand', it.rel),
        path.join(outDir, 'subpackages/assets_bg', it.rel)
      ].forEach(function (p) {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      });
      var lineRe = new RegExp('[ \\t]*"' + it.key + '":\\s*"[^"]+",?\\r?\\n?', 'g');
      distCfgText = distCfgText.replace(lineRe, '');
    });
    distCfgText = distCfgText.replace(/,(\s*\};)/g, '$1');
    fs.writeFileSync(distCfgPath, distCfgText, 'utf8');
  }

function safeMinifyJs(code, fileLabel) {
  var out = '';
  var i = 0;
  var n = code.length;
  var prevSig = '';
  var prevWord = '';
  var REGEX_PREV_WORDS = {
    'return': 1, 'throw': 1, 'case': 1, 'delete': 1, 'void': 1, 'typeof': 1,
    'yield': 1, 'await': 1, 'in': 1, 'instanceof': 1, 'new': 1, 'of': 1,
    'else': 1, 'do': 1
  };
  var REGEX_PREV_CHARS = '([{,;:?=!&|^~+-*/%<>';

  function isIdentStart(c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$'; }
  function isIdentPart(c) { return isIdentStart(c) || (c >= '0' && c <= '9'); }
  function canStartRegex() {
    if (!prevSig) return true;
    if (prevWord && REGEX_PREV_WORDS[prevWord]) return true;
    return REGEX_PREV_CHARS.indexOf(prevSig) !== -1;
  }

  while (i < n) {
    var ch = code[i];
    var next = code[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && code[i] !== '\n') i++;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      var hasNl = false;
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') hasNl = true;
        i++;
      }
      i += 2;
      out += hasNl ? '\n' : ' ';
      continue;
    }

    // Single or double quoted string
    if (ch === '"' || ch === "'") {
      var q = ch;
      out += ch;
      i++;
      while (i < n) {
        var sc = code[i];
        out += sc;
        i++;
        if (sc === '\\' && i < n) { out += code[i]; i++; }
        else if (sc === q) break;
      }
      prevSig = q;
      prevWord = '';
      continue;
    }

    // Template literal (simple safe copy)
    if (ch === '`') {
      out += ch;
      i++;
      while (i < n) {
        var tc = code[i];
        out += tc;
        i++;
        if (tc === '\\' && i < n) { out += code[i]; i++; }
        else if (tc === '`') break;
      }
      prevSig = '`';
      prevWord = '';
      continue;
    }

    // Regex literal
    if (ch === '/' && canStartRegex()) {
      out += ch;
      i++;
      var inClass = false;
      while (i < n) {
        var rc = code[i];
        out += rc;
        i++;
        if (rc === '\\' && i < n) { out += code[i]; i++; }
        else if (rc === '[') inClass = true;
        else if (rc === ']') inClass = false;
        else if (rc === '/' && !inClass) break;
        else if (rc === '\n') break;
      }
      while (i < n && isIdentStart(code[i])) { out += code[i]; i++; }
      prevSig = 'r';
      prevWord = '';
      continue;
    }

    // Identifier / keyword
    if (isIdentStart(ch)) {
      var wStart = i;
      i++;
      while (i < n && isIdentPart(code[i])) i++;
      var word = code.slice(wStart, i);
      out += word;
      prevSig = 'w';
      prevWord = word;
      continue;
    }

    // Whitespace tracking
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      out += ch;
      i++;
      continue;
    }

    out += ch;
    prevSig = ch;
    prevWord = '';
    i++;
  }

  var lines = out.split(/\r?\n/);
  var cleaned = [];
  for (var li = 0; li < lines.length; li++) {
    var trimmed = lines[li].trim();
    if (trimmed) cleaned.push(trimmed);
  }
  var result = cleaned.join('\n') + '\n';
  try {
    // Syntax check minified JS before emitting
    new Function(result);
  } catch (err) {
    throw new Error('[safeMinifyJs] Syntax check failed for ' + (fileLabel || 'unknown') + ': ' + err.message);
  }
  return result;
}

  var jsDir = path.join(outDir, 'js');
  var origJsBytes = 0;
  var minJsBytes = 0;
  fs.readdirSync(jsDir).forEach(function (file) {
    if (!/\.js$/i.test(file)) return;
    var fp = path.join(jsDir, file);
    var src = fs.readFileSync(fp, 'utf8');
    origJsBytes += Buffer.byteLength(src, 'utf8');
    var min = safeMinifyJs(src, targetName + '/js/' + file);
    fs.writeFileSync(fp, min, 'utf8');
    minJsBytes += Buffer.byteLength(min, 'utf8');
  });
  console.log('[minify] ' + targetName + ' js: ' + (origJsBytes / 1024).toFixed(1) + ' KB -> ' + (minJsBytes / 1024).toFixed(1) + ' KB (saved ' + ((origJsBytes - minJsBytes) / 1024).toFixed(1) + ' KB)');

  var stats = calcDirStats(outDir, true);
  var totalStats = calcDirStats(outDir, false);
  var firstKB = stats.totalBytes / 1024;
  var totalMB = totalStats.totalBytes / (1024 * 1024);
  console.log('[build_release] ' + targetName + ' -> first-pkg ' + stats.fileCount + ' files, ' + firstKB.toFixed(1) + ' KB | total-pkg ' + totalStats.fileCount + ' files, ' + totalMB.toFixed(2) + ' MB');
  if (stats.totalBytes > FIRST_PKG_LIMIT) {
    throw new Error('[build_release] ' + targetName + ' first-pkg ' + firstKB.toFixed(1) + ' KB exceeds limit ' + (FIRST_PKG_LIMIT / 1024).toFixed(0) + ' KB!');
  }
  if (totalStats.totalBytes > TOTAL_PKG_LIMIT) {
    throw new Error('[build_release] ' + targetName + ' total-pkg ' + totalMB.toFixed(2) + ' MB exceeds limit ' + (TOTAL_PKG_LIMIT / (1024 * 1024)).toFixed(1) + ' MB!');
  }
  return { first: stats, total: totalStats };
}

function checkAdIdsRelease(strictRelease) {
  var adIdsPath = path.join(ROOT, 'js/ad_ids.js');
  if (!fs.existsSync(adIdsPath)) return;
  var raw = fs.readFileSync(adIdsPath, 'utf8');
  if (/placeholder/i.test(raw)) {
    var msg = '[ad_ids] Detected placeholder adUnitId(s) in js/ad_ids.js! Replace with real WeChat/Douyin adUnitIds before store submission.';
    if (strictRelease) {
      throw new Error(msg + ' Aborted due to --strict-release.');
    }
    console.warn('WARNING: ' + msg);
  }
}

if (require.main === module) {
  var strictRelease = process.argv.indexOf('--strict-release') >= 0;
  checkAdIdsRelease(strictRelease);
  scanAndSyncAssets();
  ensureDir(DIST_DIR);
  buildTarget('wechat', 'WECHAT', 'project.config.json');
  buildTarget('douyin', 'DOUYIN', 'project.tt.json');
}

module.exports = { scanAndSyncAssets: scanAndSyncAssets, checkAdIdsRelease: checkAdIdsRelease };
