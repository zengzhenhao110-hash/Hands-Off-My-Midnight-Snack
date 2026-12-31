# 《别动我的夜宵》（Hands Off My Midnight Snack）开发交接与架构总览（v1.8.0）

> 本文档专为协作者与 **Antigravity AI 开发助手** 编写：读取本文件即可完整掌握当前项目的玩法设计、交互操作、代码架构、资源管线、合规红线与验证流程。

---

## 1. 项目总览与技术栈

- **游戏定位**：100% 原创 9:16 竖屏（逻辑分辨率 `750×1334`）美食题材塔防 + 合成 + 肉鸽小游戏。
- **目标平台**：微信小游戏（`wx`）、抖音小游戏（`tt`）、Web / GitHub Pages 浏览器端。
- **技术架构**：
  - **纯原生 JavaScript（UMD + `globalThis.NightSnack` 命名空间）**，零重型引擎依赖，无 ESM `import`/`export`。
  - **HTML5 Canvas 2D** 高清贴图渲染 + 仿 Spine 弹性物理动效 + 6 层无缝圆角公路 + 离屏静态舞台缓存。
  - **Web Audio API + 100 轨立体声 MP3**（Web 端 `fetch + decodeAudioData` 单次锁缓存，小游戏端 `createInnerAudioContext` 8 实例池 + 每音效 4 通道/50ms 节流与高优先级抢占保护；全部 20 首 BGM 均为 `44.1kHz / 96kbps / 40~58s` 无缝淡入淡出长循环；支持 Pitch Shift ±9%、Audio Ducking -6dB、Spatial Audio 左右声道、轻量化 Adaptive Music 与一键总静音 `settings.muted`）。
- **当前版本规模（`APP_VERSION = 'v1.8.0'`）**：
  - **388 张** 高清商业图片（`assets/{bg,foods,enemies,ui,props,snacks,vfx,skins}/`）+ 预置 `bg_lv01..80` 独立关卡背景与 `bg_ch1..8` 分包规则
  - **100 轨** 立体声 MP3（`assets/audio/`，20 首 BGM 全部 `44.1kHz / 96kbps / 40~58s` 无缝微淡入淡出）
  - **8 章 80 关 80 条独立路线（`LEVEL_ROUTE_LIBRARY` 80/80 唯一签名）** + 无尽守夜模式 + 每日菜单挑战
  - **首页商业级重构（v1.8.0）**：`drawIconMedallion` 专用小图标按钮（彻底消除宽幅横幅压扁畸变）；两侧统一 `100×92` 对称木牌（左补给/攻略/换景、右扭蛋/排行）；底部黄金三联出战排（左翼选关 `156×118` + 中央主战 `366×128` + 右翼无尽 `156×118`）；移除首页木栏版本号水印（移至设置弹窗底部）。
  - **英雄脚底技能充能条 & 战斗 66px 战术木纹条（v1.8.0）**：每名美食单位维护 `skillMaxCd`/`skillChargeRatio`/`skillCastFlash`，脚底绘制 `58×7px` 超薄充能进度条与大招短技能名；战斗长屏底部新增 `66px` 战术木纹条（左放羁绊/流派徽章、右放 `🎬 试用 Lv.3 榴莲重炮` 胶囊），消除 `140px` 死棕空带；图鉴翻页信息改为深木底胶囊 + `#FEF08A` 描边高对比亮字，未解锁 `🔒 2x` 使用实心深木描边底色。
  - **全站大字高清化 & 去花重分层 VFX**：清零全部 `<16px` 代码极微字（战斗 HUD `20~24px` 粗体 `4px` 描边、底栏 3 大按钮 `29px`/`20px`、首页导航 `22px`、留声机 `pageSize=8` 大卡排版）；美食 `106×106`、敌人最小半径 `>= 26`（Boss `60~66`）；所有光环/锅气/羁绊全部下沉到脚底扁平透视层，严禁糊脸，设置中新增“清爽特效模式（`settings.cleanVfx`，默认开启）”。
  - **6 层打击感反馈**：0.07s 双段枪口火光+地光反射、方向性后坐力、定向微震屏（普攻不震）、离屏纯白剪影受击闪白+轻晃、0.32s 漫画击飞+多彩星粒+顿帧、4 层独立打击音效（含 `playKillPop`）。
  - **全机型自适应排版**：`battleScale` 短屏等比微缩 + `logicalToBattleWorld` 触控逆变换 + 首页弹性布局 + 首页/战斗顶栏【🔊/🔇 一键静音】（0 胶囊重叠）+ 子页面 `84px` 紧凑木头栏。
  - **3 种可击碎障碍物 + 点击集火准星 `🎯` + 道具全清金勋章 + 2.5s 开波预警气泡 + 5 张暴走进化彩卡**
  - **18 种美食**（Lv1~Lv5 阶梯进化 + 4 大职阶被动）+ **34 种坏蛋**（含 9 大首领）+ **全角色 5 套皮肤**
  - **26 套** 自动化测试脚本（`tests/verify_*.js`，含 `verify_v18_home_skillbar_polish.js`）
  - 双端首包体积严格控制在 **`<= 2.30 MB (2356 KB)`**

---

## 2. 详细具体操作与核心玩法设计

### 2.1 战斗操作（竖屏单手全兼容：鼠标 / 触屏）
1. **自动开火 + 阵地站位（6×7 战略网格 / 12 美食盘位）**：
   - 美食放置于与路线分离的圆形餐垫/增益底座（攻击/攻速/暴击/射程格）上自动索敌开火；未解锁格显示冰封或餐盘盖锁。
   - **点击美食**：高亮显示当前攻击范围圆环、风味职阶徽章；若为 `food_11`（蛋糕公主），同步高亮上下左右 4 个十字邻格（+15% 增益）。
2. **手动拖拽换位与合成**：
   - 按住任意美食拖动时，显示半透明跟随残影 + 实时攻击范围圆环 + 45px 磁吸目标高亮。
   - 拖至空位/不同美食格：**换位**（触发“饱腹拦截”/“锅气余温”等贴路被动提示）。
   - 拖至**同种同星级**美食格（最高 Lv.5）：**手动拖拽合成**，升星体型变大、火力翻倍、全套弹道形态质变，并**额外返还 +20 金币**。
3. **底部三大核心操作按钮（`y=1138`）**：
   - **召唤美食（左）**：消耗金币在空位召唤 1 级伙伴（价格随场上数量递增、合成腾位回落；内置“连续 3 次未出同款第 4 次必出可合成同款”保底）。
   - **一键合成（中）**：自动合并场上最高可合成对（无手动返币，但正常累加合成次数与锅气）。
   - **大厨锅铲（右）**：主动冷却技能，点击后全屏拍退敌人 180px + 拍扁形变 + 眩晕 2.2 秒 + 碎片与震屏。
4. **交互式赏金蛋盒 & 锅气暴走 & 倍速**：
   - 第 2 关及后续策略关路上会出现 `breakable_egg` 赏金蛋盒，玩家可**直接点击敲碎**（或由附近美食顺带打碎），爆 `+80` 金币并当场变成可用的强力增益餐盘。
   - 击退与合成积攒**锅气条**，满 100 触发 10 秒全队狂暴加速与沸腾汤底特效；通关第 2 关永久解锁 **2x 倍速**。
5. **小白 5 步互动教程（`tutorialV14`）**：
   - 首次进入第 1 关自动开启（不锁死战斗）：① 拖拽美食到增益格（显示射程飙升特效）→ ② 金币召唤新伙伴 → ③ 同款拖拽合成升星 → ④ 相邻套餐羁绊连线（汉堡+薯条）→ ⑤ 大厨锅铲全屏拍晕。
   - 支持右上角【跳过教学】，并在首页【攻略】与战斗【暂停】弹窗随时点击【🎓 重温小白教程】。

### 2.2 肉鸽、羁绊与美食职阶体系
- **每 2 波肉鸽三选一（第 2/4 波后）**：
  - 使用 5 系 2.5D 元素卡牌框（辣味/冰冻/暴击/经济/通用），严格按场上已有单位过滤（未上阵某美食不出其专属强化），第 2 轮起同流派权重 ×2.5。
  - 支持【🎬 刷新（`AD_03`）】与传说卡出现时的【🎬 全员都要（`AD_04`）】。
- **4 大美食风味职阶（`CULINARY_ROLES`）**：
  - **顶饱主食（`staple_tank`）**：包子、小龙虾 — 贴路召唤物血量+25%、冷却-15%。
  - **爆炒猛火（`wok_melee`）**：汉堡、辣椒、寿司、臭豆腐 — 贴脸攒锅气+35%、暴击+8%。
  - **脆爽狙击（`crispy_ranged`）**：薯条、披萨、饺子、拉面、榴莲、烤冷面、羊肉串、烤生蚝 — 超远射程伤害+18%。
  - **解腻特调（`flavor_support`）**：奶茶、冰淇淋、蛋糕、冰粉 — 控场持续+15%，蛋糕十字中心增益。
- **8 组夜宵套餐羁绊（`SYNERGIES`）**：相邻摆放特定美食触发连线加成（如肥宅套餐、冰火两重天、碳水防线等）。

### 2.3 首页大厅与 7 大功能系统（750×1334 零重叠布局）
- **顶栏（胶囊安全避让 `x <= 542`）**：金币/星星/食材三联资源条（带飞币弹跳与滚动数字）+ 🎵 深夜留声机（4 分类筛选：全部/🔥 燃向/🎉 娱乐/🌙 深夜，共 20 首）+ ⏭ **一键切下一首** + 设置（含用户协议/隐私政策/添加到我的小程序）。
- **发光厨神大名牌匾（`btn_home_name_plaque`）**：位于 Logo 下方，斜向扫光 + 六星芒闪烁；首次通关第 1 关胜利后自动弹出【🏆 厨神留名仪式】（含 24 个趣味大名骰子 + 三端键盘输入），点击牌匾也可随时改名。
- **动态 C 位展台 & 输出榜**：自动按历史伤害排序将输出王放 C 位并戴皇冠，点击下方横幅查看【关卡输出 / 历史总输出 / 上局输出】三页签榜单。
- **左 4 + 右 3 悬浮功能区 + 底部 6 导航 Dock**：
  - 左侧：补给箱（`AD_07`）、关卡/星级礼盒（5★/15★/30★）、📖 深夜厨房攻略宝典（三页签：套餐配方/美食职阶/推荐阵容）、🎨 **首页 6 主题一键换景**（`auto` + 6 套独立场景）。
  - 右侧：小厨娘（点击洗牌轮播 16 条防重复实战攻略）、🌙 无尽守夜、🏆 好友排行榜（含海报邀战）、🎰 **深夜美食扭蛋机**（每日免费 1 抽 + 看视频免费 5 抽 `AD_11` + 金币单抽 150 / 五连 680，每 5 抽硬保底未拥有完整皮肤）。
  - 底部 Dock：图鉴（18 美食 & 32 坏蛋 + **交互式 3D 旋转赏析台** + 5 皮肤衣橱）、厨房（5 装修 + 3 天赋）、集市（IAA 补给 + 5 次广告送免广快通券）、每日菜单、七日签到（Day2 送寿司忍者、Day7 送黄金汉堡王皮肤）、成就系统。

### 2.4 防审美疲劳 40 景与 5 段式过关结算
- **每 2 关一换景**：`getLevelTerrainVariant(levelId)` 将每章 10 关分为 `1-2 / 3-4 / 5-6 / 7-8 / 9-10` 5 个视觉阶段，轮换背景图、昼夜色调遮罩与动态天气粒子（雪花/暴雨/火星/蒸汽/樱花/金粉/霓虹）。
- **5 段式多巴胺过关结算**：3 波烟花与美食欢呼 → 胜利印章砸屏 + **10 套绝不重样动态大名花式表扬**（`save.lastPraiseThemeIds` 5 次防重）→ 三金星逐颗升调弹出 → 14 枚先散射再汇聚的贝塞尔飞币撞击顶栏钱包 → 蔡格尼克最近目标进度条 + 拇指黄金区大按钮（翻倍领取 `AD_02` 30% 暴击 3 倍 / 下一关）。

---

## 3. 代码模块结构与文件索引

| 文件路径 | 核心职责 |
| :--- | :--- |
| [js/config.js](file:///d:/AI/biedongwoxiaoye/js/config.js) | 全局版本号（`v1.4.0`）、`AssetManifest`（388 图）、`AvailableExternalAssets`、8 章 80 关配置、`CHAPTER_STAGE_VISUALS`（40 景）、`HOME_BG_THEMES`、18 美食/32 坏蛋/皮肤/职阶/羁绊/肉鸽/`BGM_CATALOG`/`PRAISE_THEMES`/`GACHA_CONFIG` |
| [js/storage.js](file:///d:/AI/biedongwoxiaoye/js/storage.js) | 本地/内存兜底存档、图鉴/装修/签到/成就/每日/输出榜/扭蛋/皮肤/教程 `tutorialV14`/玩家大名/10 套防重表扬/首页主题状态管理 |
| [js/platform.js](file:///d:/AI/biedongwoxiaoye/js/platform.js) | 微信 `wx` / 抖音 `tt` / Web 三端适配、胶囊避让安全区、触控坐标实时校准（`360×640`/`390×844`/`412×915`）、短震动、三端键盘输入 `openTextInput` |
| [js/assets.js](file:///d:/AI/biedongwoxiaoye/js/assets.js) | P0/P1/P2 三级流式图片加载、`hero_evo`/`chapter_expand`/`assets_bg` 分包加载与重试 |
| [js/audio.js](file:///d:/AI/biedongwoxiaoye/js/audio.js) | 100 轨 MP3 接入、`loadWebBuffer` 单次加载锁、6 实例池与节流、Web Audio 合成兜底、BGM 自动/手动切歌 |
| [js/ad.js](file:///d:/AI/biedongwoxiaoye/js/ad.js) & [js/ad_ids.js](file:///d:/AI/biedongwoxiaoye/js/ad_ids.js) | 11 个激励视频广告位（`AD_01`~`AD_11`）封装、Web 端 3 秒模拟弹窗、免广快通券抵扣 |
| [js/analytics.js](file:///d:/AI/biedongwoxiaoye/js/analytics.js) & [js/cloud_sync.js](file:///d:/AI/biedongwoxiaoye/js/cloud_sync.js) | 18 个商业埋点封装与云存档防抖同步骨架 |
| [js/engine.js](file:///d:/AI/biedongwoxiaoye/js/engine.js) | 核心战斗引擎（召唤、手动/一键合成、18 种美食 Lv1~5 弹道质变、羁绊、锅铲、锅气、蛋盒、肉鸽、伤亡统计、`tutorialV14` 5 步状态机） |
| [js/render_art.js](file:///d:/AI/biedongwoxiaoye/js/render_art.js) | 离屏舞台缓存、6 层平滑公路、全角色/皮肤/特效矢量兜底与真图动效、天气粒子、3D 赏析台、CJK 避头点与原子词元排版、按钮 3 步物理反馈 |
| [js/renderer.js](file:///d:/AI/biedongwoxiaoye/js/renderer.js) | 全屏界面与弹窗渲染（首页、选关、战斗 HUD/教程/三选一/结算、图鉴/3D 衣橱、留声机、扭蛋、留名、攻略、设置/协议）与命中区域注册 |
| [js/main.js](file:///d:/AI/biedongwoxiaoye/js/main.js) | 主循环、异常保护、指针/拖拽磁吸交互、飞币/烟花演出、全部按钮事件分发 |
| [build_inline_preview.js](file:///d:/AI/biedongwoxiaoye/build_inline_preview.js) | 一键内联脚本与图片生成单文件 `preview_inline.html` 并同步 `tools/export_store_assets.html` |
| [build_release.js](file:///d:/AI/biedongwoxiaoye/build_release.js) | 扫描同步 `assets/` 并打包纯净 `dist/wechat/` 与 `dist/douyin/`（自动三路分包 + 调试代码剥离 + 敏感资源剔除） |

---

## 4. 不可突破的开发红线（改动前必读）

1. **纯广告合规红线**：`Config.MonetizationConfig.ENABLE_IAP` 必须保持 **`false`**，界面严禁出现付费入口；所有可交付代码/配置/HTML/JSON 严禁出现 `tests/verify_release.js` 所列违规敏感词。
2. **UMD 模块规范**：所有 `js/*.js` 必须使用 IIFE UMD 挂在 `globalThis.NightSnack` 下，严禁引入 ESM `import`/`export`；严禁在同一作用域内重复声明同名函数。
3. **三路分包与首包体积上限**：微信与抖音首包必须严格 **`<= 2356 KB`（`2.30 MB`）**。新增大图片/非首屏资源必须放入 `subpackages/hero_evo/`、`subpackages/chapter_expand/` 或 `subpackages/assets_bg/`（`build_release.js` 规则同步更新）。
4. **零闲置资产**：放入 `assets/` 的每一张图片和每一首 MP3 必须同步注册到 `js/config.js`（`AssetManifest`）或 `js/audio.js`（`ALL_TRACKS`）。
5. **UI 与布局红线**：
   - 全部卷轴弹窗控件必须严格落在 `SCROLL_INNER (x=156, w=438, right=594)` 安全区内；
   - 首页所有可点击元素必须保持 **0 AABB 重叠** 且避让右上角胶囊区（`capsuleLeft=550, capsuleBottom=112`）；
   - `btn_chef_open_guide` 气泡必须在首页最后绘制以保持最高 Z-Index。

---

## 5. 标准开发、构建与验收闭环

每次修改代码或增减美术/音频资源后，**必须依次执行以下 3 步并全部通过**：

```powershell
# 1. 生成单文件内置预览页（同步内联依赖）
node build_inline_preview.js

# 2. 打包微信/抖音纯净发版目录（自动校验资产并分包）
node build_release.js

# 3. 跑通全套 22 组自动化门禁测试（必须 22/22 PASS，0 failed）
Get-ChildItem tests\verify_*.js | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { throw $_.Name } }
```

- **本地预览**：双击 `preview_inline.html` 即可免服务器试玩；或运行 `start_preview.bat` 后访问 `http://127.0.0.1:8088/preview.html`（调试版）或 `http://127.0.0.1:8088/index.html`（正式版）。
- **多人协作建议**：每次开发前先 `git pull origin main`，改完功能跑通上述 3 步后再 `git commit` 与 `git push`。
