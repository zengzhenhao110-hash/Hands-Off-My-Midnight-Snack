# 《别动我的夜宵》最终 10 分商业化冲刺：开发总执行单与提示词包（QA_SPEC_05）

> **本轮重大突破**：  
> 1. **美术大爆发**：本窗口已直接生成、切图、去背并压缩落盘 **44 张全新商业级 Q 版漫画透明底 PNG**（总计仅约 **0.8 MB**），至此 `assets/` 目录已实装 **58 张高清图片 + 18 个 MP3 商业音频 = 76 个成品媒体资源**！  
>    - **全游 18 种敌人 & 5 大章节 Boss（18/18）**：100% 全部配齐高清贴图！彻底告别代码画的蚂蚁/圆圈小怪！  
>    - **全游 12 位基础美食（12/12）**：100% 全部配齐！  
>    - **全游 12 位 `Lv3` 觉醒形态（12/12）**：100% 全部配齐！  
>    - **主力 8 位 `Lv5` 究极金色暴走形态（`food_01_lv5`~`food_08_lv5`）**：已配齐！  
>    - **第 1~3 章 2.5D 立体障碍物（`prop_milk/egg/pot/bowl`）**：已配齐！  
> 2. **音频全齐**：`assets/audio/` 下 **18 个 MP3**（`174.9 KB`）已就绪。

---

## 第一部分：给开发窗口的「10 分商业化冲刺」总执行清单

请开发窗口严格按以下 **P0 → P1** 顺序合入代码（保持 `ENABLE_IAP = false` 个人纯广告首发红线、全套 6 个 `tests/verify_*.js` 零报错、双端包体 `<= 3.6 MB`）：

### P0-1：全量接入已落盘的 44 张新高清 PNG（`js/config.js` + `js/render_art.js` + `build_release.js`）
1. **扩展 `AssetManifest` 与 `AvailableExternalAssets`**：
   - 新增 `foodEvolutions` 分组：接入已落盘的 `food_01_lv3` ~ `food_12_lv3`（12 张）和 `food_01_lv5` ~ `food_08_lv5`（8 张），并预留 `food_09_lv5` ~ `food_12_lv5` 槽位。
   - 新增 `props` 分组：接入 `prop_milk.png`, `prop_egg.png`, `prop_pot.png`, `prop_bowl.png`（预留 `prop_locker`, `prop_barrel`）。
   - `enemies` 分组下全部 18 个敌人/Boss 文件均已存在，确保 `build_release.js` 扫描 `['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx']` 并自动同步 `AvailableExternalAssets` 与 `build_inline_preview.js` Base64 内联映射。
2. **渲染切换规则（`js/render_art.js`）**：
   - `drawFoodUnit()`：当 `lv >= 5` 优先取 `foodEvolutions[id + '_lv5']`，`lv >= 3`（或 `_lv5` 暂缺时）优先取 `foodEvolutions[id + '_lv3']`，否则取 `foods[id]`。拿到真图后 **100% 用 `drawImage` 渲染**，只叠加底座星级光盘、职业攻击动画（拳风/弓箭/炮火/法阵）与等级角标，**绝不叠加旧矢量人体线条**。
   - `drawTerrainPathsAndObstacles()`：当 `Assets.getImage('props', 'prop_' + obs.type)` 拿到真图时，直接用 `drawImage` 渲染 2.5D 立体牛奶盒/蛋托/汤锅/大瓷碗，彻底告别扁平矢量障碍物！

### P0-2：接入已落盘的 18 个 MP3 商业音频（`js/audio.js` + `build_release.js`）
- 按 [QA_SPEC_03](file:///d:/AI/biedongwoxiaoye/docs/QA_SPEC_03_回归验收_商业音频与IAA_IAP十分变现全案.md) 第二部分落地：
  - Web 端 `fetch + AudioContext.decodeAudioData` 缓存 + 微信/抖音 `createInnerAudioContext` 池（6 并发上限 + `50ms` 同音轨防爆音节流），缺失时 100% 回退现有 `playTone()`；
  - `playMerge(level)` 路由 `sfx_merge_1 / 3 / 5`；`playShoot(foodId)` 路由 `sfx_punch / arrow / cannon / magic`；锅气暴走 BGM 加速至 `1.12x`；切后台自动暂停。
  - `build_release.js` 复制 `assets/audio/*.mp3` 至双端 `dist/`（不打进 `preview_inline.html` Base64）。

### P0-3：补齐 2.5D 立体进度条与修复最后 1 处 UI 重叠（`js/render_art.js` + `js/renderer.js`）
- 按 [QA_SPEC_02](file:///d:/AI/biedongwoxiaoye/docs/QA_SPEC_02_2.5D立体进度条与美术资源接入清单.md) 第一部分实现统一 `Art.drawProgressBar25D(ctx, opts)`（5 层：立体底托投影 + 内凹暗槽 + `lagHp` 受击延迟白黄缓冲条 + 三段渐变斜向糖果纹 + 顶部玻璃反光与破框徽章）：
  - **顶部锅气条**：加上左侧破框立体 `🔥` 圆徽章与滚动斜纹；
  - **波次推进条**：在 `波次 X/5` 旁增加 `240×18` 2.5D 推进条（每波小金珠节点 + 末波 `💀` 节点）；
  - **Boss 大血条**：加上 `lagHp` 延迟掉血白黄缓冲带 + `50%` 金色狂暴预警刻度线；
  - **UI 重叠修复**：把战斗右上角 `🔥 XX 连击!` 徽章从 `y≈152` 下移至 **`y = 205`**（或温度牌正下方），彻底解决它压住 `❄️ 4℃` 温度牌的问题。

### P1：玩法流派权重 + IAA/IAP 商业化闭环（`js/config.js` + `js/engine.js` + `js/ad.js`）
- 按 [QA_SPEC_03](file:///d:/AI/biedongwoxiaoye/docs/QA_SPEC_03_回归验收_商业音频与IAA_IAP十分变现全案.md) 第三部分落地：
  - **4 大肉鸽流派保底**：为 `ROGUELIKE_CARDS` 加上 `archetype` 标签（火/冰/召唤/暴击），第 2 轮起场上主力同流派词条抽取权重 `×2.5`。
  - **高转化看广告点**：`AD_02` 结算双倍升级为 **30% 概率暴击 3 倍**；Boss 波救场弹窗显示 `Boss 仅剩 XX% 血！`；预留 `AD_09`（差 1 个合 Lv5 免费直出同款）。
  - **IAP 双模式开关**：保留 `ENABLE_IAP = false` 隐藏所有付费 UI；在 `Config.IAP_SKUS` 与 `Ad.showRewarded()` 预留 `6元首充 / 30元终身免广告特权卡 / 18元月卡 / 30元战令 / 68元基金` 与“特权免看直领”接口，企业版一键 `true` 即可上线。

---

## 第二部分：直接复制发给开发窗口的「黄金执行提示词」

> 复制下方整段文字，直接发给你的开发窗口即可：

```text
我已经在 assets/ 目录下放入了 44 张全新高清透明底 PNG（补齐全部 18 种敌人与 5 大章节 Boss、缺失的 4 位基础美食 food_06/09/10/11、全 12 位 Lv3 觉醒形态、food_01~08 的 Lv5 究极金色形态、以及第 1~3 章 2.5D 立体障碍物 prop_milk/egg/pot/bowl），同时在 assets/audio/ 放入了 18 个轻量化商业 MP3 音频（共 174.9 KB）。

请严格阅读 docs/QA_SPEC_02_2.5D立体进度条与美术资源接入清单.md、docs/QA_SPEC_03_回归验收_商业音频与IAA_IAP十分变现全案.md 和 docs/QA_SPEC_05_最终10分商业化冲刺_开发总执行单与提示词包.md，按以下 4 件事一次性落地并交付验收：

1. 全量接入 44 张新贴图 + 18 个 MP3 音频：
   - 在 js/config.js 扩展 AssetManifest（新增 foodEvolutions 和 props 分组，预留 snacks/vfx/food_09_lv5~12_lv5 槽位），并在 build_release.js 同步扫描 ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx'] 及复制 assets/audio/*.mp3（不要把 MP3 打进 preview_inline.html 的 Base64）。
   - 在 js/render_art.js 升级 drawFoodUnit() 按 Lv5 -> _lv5、Lv3/4 -> _lv3、Lv1/2 -> 基础图的优先级读取真图（无图自动降级），且在 drawTerrainPathsAndObstacles() 优先用真图渲染 prop_milk/egg/pot/bowl。
   - 在 js/audio.js 接入 assets/audio/*.mp3（Web 端 fetch + decodeAudioData 缓存，微信/抖音 createInnerAudioContext 池 + 50ms 节流防爆音，缺失时静默回退现有合成音），实现 1/3/5 阶合成音阶、4 职业攻击音效与锅气暴走 BGM 1.12x 加速。

2. 落地 2.5D 立体进度条与修复最后 1 处 UI 重叠：
   - 在 js/render_art.js 新增 Art.drawProgressBar25D(ctx, opts)（保持与 tests/verify_*.js 的 Canvas Mock 100% 兼容，不用 clip/bezierCurveTo），升级：顶部锅气条（加左侧破框🔥徽章与斜向流动糖果纹）、波次推进条（新增 240x18 2.5D 节点条）、Boss 大血条（加 lagHp 受击延迟白黄缓冲条与 50% 狂暴刻度线）。
   - 修复战斗右上角「连击!」徽章压住「❄️ 4℃」温度牌的问题（把连击徽章下移至 y=205）。

3. 落地玩法流派保底 + IAA/IAP 商业化框架：
   - 为肉鸽三选一加上 4 大流派 archetype 权重保底（第 2 轮起同流派权重 x2.5）。
   - 升级 AD_02（30% 概率暴击 3 倍）、Boss 残血救场锚点提示、预留 AD_09，并按 QA_SPEC_03 补齐 Config.IAP_SKUS 与特权免看直领逻辑，但严格保持 ENABLE_IAP = false（零付费入口、零 ¥ 字样）。

4. 全部改完后重新运行 node build_inline_preview.js、node build_release.js（确保双端首包 <= 3.6 MB）及全部 6 套 tests/verify_*.js 确保 0 报错，并 git commit 提交。
```

---

## 第三部分：剩余 34 张锦上添花素材（已备好 Prompt，额度重置后可继续补全）

本轮已落盘 **58 张图片 + 18 个音频 = 76 个资源**，剩余的 34 张“锦上添花”素材（`food_09_lv5~12_lv5`、第 4~5 章障碍、5 份底部夜宵高清小图标、UI 表情与宝箱/锅铲、6 个专属弹幕、6 张 9:16 场景图）的精确命名与 Prompt 已完整收录在 [QA_SPEC_04_全量92张商业美术总清单与出图脚本.md](file:///d:/AI/biedongwoxiaoye/docs/QA_SPEC_04_全量92张商业美术总清单与出图脚本.md) 第三节（对应 `sheet_12` ~ `sheet_18` 及 `bg` 19~24），等生图额度重置后随时可一键补齐！
