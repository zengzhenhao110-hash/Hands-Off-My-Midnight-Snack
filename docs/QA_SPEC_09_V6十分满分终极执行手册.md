# 《别动我的夜宵》V6.0 十分满分终极执行手册（QA_SPEC_09）

> **定位**：QA / 美术 / 商业化策划窗口交付给 **开发窗口** 的 10/10 满分总控改造规范。  
> **目标**：彻底解决当前版本「选卡抖动、按钮画风不统一、首页各章展台雷同、无法展示最高输出美食、6~8章与16新怪未激活、测试盲区、缺商业化聚合页」全部问题，让游戏在 **客户玩法、测试用例、充钱看广告、游戏响应、动画特效** 五大维度全部达到 **9.8~10 分**。

---

## 一、新增与全量磁盘资产清单（开发窗口直接接线，禁止留空）

### 1. 本轮新增 32 张国潮暖木金丝商业 UI 素材（已全部写入 `assets/ui/`）

| 分组 | 文件名 (`assets/ui/*.png`) | 用途与渲染要求 |
| :--- | :--- | :--- |
| **国潮通用大按钮** | `ui_btn_jade.png` / `ui_btn_gold.png` / `ui_btn_crimson.png` / `ui_btn_azure.png` | 替换所有绿色/橙色/红色/蓝色通用糖果按钮（三选一选择、每日挑战、底部三按钮、刷新/全都要、集市购买等） |
| **国潮导航/小按钮** | `ui_btn_wood_sq.png` / `ui_btn_wood_pill.png` / `ui_btn_arrow_left.png` / `ui_btn_arrow_right.png` | 替换首页侧边方按钮（补给/关卡/无尽/排行）、返回/设置/暂停浅底木牌药丸按钮、首页章节切换左右金牌箭头 |
| **国潮三选一卡框 & MVP横幅** | `ui_card_common_wood.png` / `ui_card_epic_wood.png` / `ui_card_legend_wood.png` / `ui_dps_badge_frame.png` | 替换三选一白底普通卡框（文字严格约束在羊皮纸内框安全区）；`ui_dps_badge_frame` 用于首页展台下方“输出王”与战报MVP横幅 |
| **首页 8 大章节圆窗沙盘** | `ui_ch_preview_1.png` ~ `ui_ch_preview_8.png` | 首页切换第 1~8 章时，在中心圆形木窗内动态展示对应章节的微缩实景沙盘，消灭“切章展台都一样” |
| **夜宵集市商业化图标** | `icon_nav_shop.png` / `icon_adfree_ticket.png` / `icon_pack_starter.png` / `icon_pack_pass.png` | 底部导航新增「集市」入口；免广快通券（看5次广告送1张）；未来 `ENABLE_IAP=true` 时的破冰礼盒/战令卷轴图标 |
| **厨师天赋 & 输出皇冠** | `icon_dps_crown.png` / `icon_talent_gold.png` / `icon_talent_atk.png` / `icon_talent_slot.png` | 首页输出王头顶悬浮皇冠；厨师永久天赋树（初始金币/全队攻击/开局格数） |
| **三选一流派徽章** | `icon_cat_spicy.png` / `icon_cat_frost.png` / `icon_cat_crit.png` / `icon_cat_econ.png` | 替换三选一卡片上的 Emoji（🔥❄️⚡🪙），统一为高精度国潮绘制徽章 |

### 2. 磁盘零闲置门禁（V5 遗留 36 张 + V6 新增 32 张 = 68 张必须 100% 注册）
- 务必把 `assets/bg/bg_subpage_tavern.jpg`、`ch1_fridge_freezer.jpg`、`ch2_stove_prep.jpg`、6 个 V5 障碍物、2 个 V5 地块、`chef_girl_cheer.png`、3 个关卡木牌、8 个 V5 暴走特效，以及上述 **32 张 V6 UI 图** 全部写入 `js/config.js` 的 `AssetManifest` 与 `AvailableExternalAssets`。
- `build_release.js` 分包策略保持微信/抖音 **主包 `<= 2.5 MB`**（严格低于 4MB 红线）：
  - 主包：首页 + 第1章 + 通用国潮 UI + P0 音效；
  - `subpackages/hero_evo/`：Lv2~Lv5 进化图 + food_13~18；
  - `subpackages/chapter_expand/`：第 2~8 章背景、扩展敌人、V2/V5/V6 扩展特效与多章 BGM。

---

## 二、玩家体验痛点手术式修复（本轮必改）

### 1. 彻底解决“选择的时候太抖了”
- **根因**：战斗中 `shakeTimer` 未与 `ROGUELIKE` / `RESULT` / `PAUSE` 弹窗隔离，且部分按钮/卡片叠加了高频 `Math.sin(t * 8)` 抖动。
- **改法**：
  1. `js/renderer.js` `_renderBattle` 中，`ctx.translate(shakeX, shakeY)` **仅包裹战场背景、道路、单位、子弹、粒子图层**，进入弹窗绘制前 `ctx.restore()`；
  2. `js/engine.js` `triggerRoguelike()` 触发时立即将 `this.shakeTimer = 0; this.shakeIntensity = 0;`；
  3. `ROGUELIKE` 卡片、选择按钮、首页侧边按钮移除所有高频 `t * 5 ~ t * 8` 抖动，改为 **2.4秒极柔微幅呼吸 (`1 + Math.sin(t * 2.6) * 0.012`)** 与按下瞬间的 `0.94` 弹性下沉。

### 2. 所有按钮统一升级为国潮木雕金丝画风（告别普通色块按钮）
- 在 `js/render_art.js` 升级 `drawCandyButton`（或新增 `drawGuochaoButton(ctx, x, y, w, h, opts)`）：
  - `theme: 'jade' | 'gold' | 'crimson' | 'azure' | 'wood_sq' | 'wood_pill' | 'arrow_l' | 'arrow_r'` 自动调用对应 `ui_btn_*` 贴图做三段式/等比拉伸；
  - 保留 `lightStyle` / 浅色木牌（`ui_btn_wood_pill`）给设置、返回、暂停，配深棕文字 `#4A2C1D` 与极轻高光，**彻底杜绝白底硬描边发糊**；
  - 三选一卡片改用 `ui_card_common_wood`（稀有/普通）、`ui_card_epic_wood`（史诗）、`ui_card_legend_wood`（传说），**文字严格排版在 `x + 26` ~ `x + cardW - 26`、`y + 92` ~ `y + 332` 的纯净羊皮纸内区，绝不压金边！**

### 3. 首页「动态章节展台」+「智能出战按钮」
- `js/renderer.js` `_renderHome`：
  1. 根据 `state.selectedChapter`（支持 `1~8` 章切换），在中央展台后方的圆形木窗区域（`cx=375, cy=405, d=270`）裁剪绘制 `ui_ch_preview_{ch}`（切换时加 `0.25s` 淡入与章节主题色调微粒：冰蓝/烈焰/暖黄/霓虹/红灯笼/炭火/紫金）；
  2. 在圆窗右上/右下角挂一个小巧的首领通缉小圆章（显示本章 Boss 头像与名称）；
  3. **修复“开始守夜”按钮总是显示第1关的问题**：计算 `targetLv = Math.min(save.unlockedLevel, ch * 10)`（若未解锁该章则显示 `🔒 通关第{(ch-1)*10}关解锁` 并灰态/跳转引导；已解锁该章则显示 `开始守夜 · 第{targetLv}关` 并直接开打该关！）。

### 4. 首页「最高输出美食站 C 位」+「🔥 美食输出展示榜」
- **数据追踪（`js/engine.js` + `js/storage.js`）**：
  1. `BattleEngine` 每次造成伤害（普攻、暴击、灼烧、毒伤、激光、榴莲爆炸、召唤小兵碰撞）均累加 `this.damageByFood[foodId] += dmg` 与 `this.killsByFood[foodId] += 1`；
  2. 战斗结算（无论胜负/无尽退出）将本局战绩写入存档 `save.foodStats[foodId] = { totalDmg, bestBattleDmg, lastBattleDmg, kills, highestLv }`；
  3. 新增 `Storage.getTopDpsFoods(3)`：按 `totalDmg` 降序排列已解锁美食（全为 0 时默认 `['food_01', 'food_02', 'food_03']`）。
- **首页 C 位展示（`js/renderer.js` `_renderHome`）**：
  1. 展台 3 个站位动态绑定 `top3 = Storage.getTopDpsFoods(3)`：**第 1 名输出王站正中 C 位（放大 2.15x + 最高解锁星级立绘 + 头顶悬浮 `icon_dps_crown.png` + 金色聚光灯）**，第 2 名站左侧，第 3 名站右侧；
  2. 展台正下方绘制 `ui_dps_badge_frame.png`，居中展示：`🔥 输出王：{name} · 累计伤害 {fmtNum(totalDmg)}  [输出榜 ▶]`；
  3. 点击输出横幅或任一展台英雄，弹出国潮卷轴 **「🔥 美食输出展示榜」** 弹窗：支持切换【历史总输出 / 上局输出】，用横向动态百分比伤害条展示前 6~8 位美食的总伤害、单局最高、击退数与最高星级！
  4. **战后结算弹窗**同步嵌入前 4 名出战美食的紧凑型输出占比条，让玩家一眼看清谁是本局大腿。

---

## 三、五大维度冲刺 10/10 满分全案改造细则

### 1. 客户玩法（7.8 → 10.0）
- **激活 8 章 80 关 + 16 新小怪 + 4 新首领**：将 `assets/` 已有第 6~8 章（烧烤摊/霓虹夜市/御膳火锅宫）及 `gecko`~`hamster_roll`、`boss_dog`~`boss_gourmet_king` 全量写入 `Config.CHAPTERS`、`Config.ENEMIES`、`getLevelConfig()`。
- **同章每关换地图与策略地形**：落地 `Config.getLevelTerrainVariant(levelId)`，奇偶关交替切换场景底图（如 `ch1_fridge` / `ch1_fridge_freezer`），每 2 关切换不同障碍与拐角路径，并激活 `tile_frost_pad`（减速30%）、`tile_spice_pad`（火伤+35%）、`tile_conveyor`、`tile_teleport_a/b`、`slot_buff_crit`、`slot_buff_range`。
- **无尽周目词缀 & 厨师天赋树**：无尽每 5 波弹出“高风险高回报词缀”，主界面/厨房新增 3 项永久天赋（初始金币/全队攻击/开局阵地格，使用 `icon_talent_gold/atk/slot`）。

### 2. 充钱与看广告（8.0 → 10.0）
- **严格合规红线**：`Config.MonetizationConfig.ENABLE_IAP = false` 保持关闭，界面严禁出现任何 `¥` / 充值 / VIP 购买按钮。
- **新增国潮「夜宵集市（`SHOP`）」底部导航第 6 入口（`icon_nav_shop.png`）**：
  - **IAA 首发态（`ENABLE_IAP === false`）**：每日免费小礼 + 3 个激励视频补给位 + **「集齐 5 次观影送 1 张免广快通券（`icon_adfree_ticket`）」** 良心循环 + 碎片兑换限定皮肤；
  - **IAP 预埋态（`ENABLE_IAP === true` 时原地自动激活）**：自动展示 6 元破冰礼（`icon_pack_starter`）、30 元终身免广/月卡/战令（`icon_pack_pass`），并打通 `wx.requestMidasPayment` / `tt.requestGamePayment` 接口骨架与防重复发货钩子。
- **高转化情绪点位**：强化 `AD_09`（场上已有 2 个 4 级同款美食且金币不足时，边缘弹出“差 1 个合 5 星神厨”金光卡片）与 `ad_opportunity / ad_click / ad_complete / ad_reward_claimed` 四步漏斗埋点。

### 3. 游戏响应与性能（7.5 → 10.0）
- **永不黑屏双保险**：修复 `js/render_art.js` 重复 `createOffscreenCanvas` 命名冲突（第 45 行改为 `createStageOffscreen`），并在 `js/main.js` `loop()` 中对 `_update` / `_render` 加 `try/catch` 隔离与单次错误日志，绝不中断 `requestAnimationFrame`。
- **三级流式冷启动**：`js/assets.js` 首帧 P0 仅加载首页必需 `<= 20` 张图（<350KB，秒开主页）；进入关卡前按章 `preloadChapter(ch)`；其余图空闲静默加载（每次 2 张，间隔 80ms）。
- **全对象池 & 降帧保护**：子弹/粒子/飘字固定上限池化（0 GC 卡顿）；连续 30 帧平均耗时 > 22ms 自动降级次要粒子。

### 4. 测试用例（7.0 → 10.0）
- **新增 `tests/verify_v6_integrity.js`**：
  1. 扫描 `js/*.js` 严禁存在同名函数重复声明（自动封杀 `createOffscreenCanvas` 类事故）；
  2. 校验 `assets/` 磁盘全部图片与 MP3 **100% 写入 `AssetManifest` 与 `Audio`**，0 闲置遗漏；
  3. 校验 `ENABLE_IAP = false` 零付费露出 & `ENABLE_IAP = true` SKU 可用性；
  4. 校验 Top-DPS 统计、80 关配置、32 只怪物与 8 章沙盘图完整性。
- **新增 `tests/verify_e2e_browser.js`**：用本机 Chrome/Playwright 实机访问 `preview_server.js`，断言 `console.error === 0`、`pageerror === 0`，自动点击验证「首页切章 → 输出榜弹窗 → 每日菜单 → 选关 → 第1关 vs 第2关画面差异 → 无尽模式非黑屏 → 三选一不抖动」。
