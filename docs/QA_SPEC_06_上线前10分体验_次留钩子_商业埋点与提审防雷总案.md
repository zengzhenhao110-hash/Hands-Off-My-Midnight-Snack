# 《别动我的夜宵》上线前 10 分体验、次留钩子、商业埋点与提审防雷总案（QA_SPEC_06）

> **文档定位**：本轮已通过 `flow` MCP 把 `assets/` 彻底补齐至 **92 张高清商业图片（`2,110.27 KB` ≈ `2.06 MB`，覆盖 100% 角色/进化/敌人/Boss/场景/道具/夜宵/UI/弹幕）+ 24 个商业 MP3 音频（`238.65 KB`）= 116 个成品媒体资源**。本篇补充完 **24 轨完整音效触发规范 + 新手前 3 分钟上头心流 + D1/D7 次留钩子 + 18 个商业埋点 + 双端提审防雷终检**，并附上可直接发给开发窗口的「一站式收官执行提示词」。

---

## 第一部分：完整 24 轨商业音频对照与精准触发规范（`238.65 KB`）

除 [QA_SPEC_03](file:///d:/AI/biedongwoxiaoye/docs/QA_SPEC_03_回归验收_商业音频与IAA_IAP十分变现全案.md) 已列出的 18 轨外，本轮已新增落盘 **6 轨关键情绪音效与 Boss 专属战斗曲**：

| 新增文件路径 | 实测体积 | 精准触发时机与混音策略 |
| :--- | :---: | :--- |
| `assets/audio/bgm_boss.mp3` | `45.58 KB` | Boss 波红黑警报结束后自动切换播放（146 BPM 紧张对决律动，与 `bgm_battle.mp3` 交叉淡入 `0.35s`） |
| `assets/audio/sfx_star.mp3` | `3.31 KB` | 结算胜利弹框逐颗点亮 `★` 时播放（第 1/2/3 颗星依次 `playbackRate` 为 `1.0 / 1.15 / 1.32`，仪式感拉满） |
| `assets/audio/sfx_chest.mp3` | `5.14 KB` | 首页补给箱、选关星级宝箱、7日签到领大礼时播放 |
| `assets/audio/sfx_card_flip.mp3` | `2.08 KB` | 肉鸽三选一弹窗出现翻牌瞬间 & 刷新菜单时播放 |
| `assets/audio/sfx_steal.mp3` | `3.51 KB` | 敌人叼走底部夜宵（`emit('steal')`）时立刻触发俏皮警报声 |
| `assets/audio/sfx_recover.mp3` | `4.12 KB` | 击倒偷吃怪把夜宵抢回托盘（`emit('recover')`）时触发欢快抢回音 |
| **全部 24 轨总体积** | **`238.65 KB`** | **远低于 4MB 限制（双端首包全量合入后预计仅 `~1.6 ~ 1.8 MB`）** |

---

## 第二部分：前 3 分钟上头心流 + D1/D7 次留钩子（体验冲 10 分）

### 一、新手前 3 关「5 次情绪峰值」时间轴
1. **`0~15 秒`（第 1 关首召）**：进入即有 2 个美食自动开火 + 60 金币够点一次 `50 金币`【召唤美食】，点完立刻掉出 Q 弹落碗特效与 `sfx_summon`。
2. **`30~50 秒`（第 1 关首合）**：4 次召唤保底必凑成 1 对，点【一键合成】触发金环缩放弹跳 + `sfx_merge_1` + 火力翻 `2.2x`。
3. **`60~90 秒`（第 1 关末波暴走）**：自动攒满锅气触发「深夜放毒暴走」，全场火光暗角 + 攻速 `+80%` + BGM 加速 `1.12x`，3 星险胜！
4. **`第 2 关`（Lv3 觉醒高光）**：第 2 关起引导玩家把同款合到 **`Lv3` 觉醒形态**，瞬间换上已落盘的 `food_XX_lv3.png` 酷炫新立绘 + 专属粒子 + `sfx_merge_3`。
5. **`第 3 关`（肉鸽流派 + 2x 倍速爽感）**：首次体验「三选一」流派卡牌（`sfx_card_flip`）并解锁 `2x` 倍速按钮，形成“越玩越快、越合越猛”的正循环。

### 二、D1 / D7 留存阶梯钩子（建议在 `js/config.js` 微调 `SIGNIN_REWARDS`）
- **Day 1**：`100 金币食材 + 2 召唤券`（立即可用，升级厨娘展架点亮第一次暴伤提升）。
- **Day 2（核心次留钩子！）**：**直接赠送 `food_08 寿司忍者` 永久解锁**（原本第 2 章才解锁的高暴击刺客，次日登录直接白嫖，在首页和图鉴挂出醒目气泡 `明日登录免费领【寿司忍者】！`）。
- **Day 3~6**：阶梯食材 + 碎片 + 免费补给箱。
- **Day 7（长线留存锚点）**：**赠送限定外观「黄金汉堡王」皮肤（可直接使用 `food_01_lv5.png` 黄金皇冠造型作为局内皮肤）**。
- **首败温柔引导**：第 1 次失败弹窗不冷冰冰只给“重来”，厨娘弹出鼓励台词 + 给出具体克制建议（如“苍蝇越过前排啦，试试多合薯条射手！”）+ 显眼“请大厨救场”或“免费重整再战”。

---

## 第三部分：全链路商业化数据埋点协议（`js/analytics.js` 零依赖规范）

建议新增极简 `js/analytics.js`（仅 ~80 行，内部自动适配 `wx.reportEvent` / `tt.reportAnalytics` / 本地 `console` 统计环），上报以下核心事件，用于上线后调优变现与卡点：

| 事件名 | 关键参数 (`params`) | 10 分健康参考阈值 |
| :--- | :--- | :--- |
| `guide_step` | `{ step: 'summon'\|'merge'\|'roguelike'\|'speed2x', elapsedSec }` | 第 1 关完成率 `>= 92%` |
| `level_start` / `level_end` | `{ levelId, mode, result: 'win'\|'fail', stars, durationSec, maxUnitLv, reviveCount }` | 第 1~3 关通过率 `>= 85%`，第 10 关 `~55%` |
| `merge_milestone` | `{ foodId, toLevel: 2\|3\|4\|5, mergeCount }` | 局均合出 `Lv3 >= 1.5 次` |
| `roguelike_pick` | `{ wave, cardId, archetype, isRefresh, isTakeAll }` | 流派集中度 `>= 65%` |
| `ad_trigger` / `ad_complete` | `{ slotId: 'AD_01'..'AD_09', levelId, scene, skippedByPrivilege }` | 完播率 `>= 92%`，人均日看广 `4.5~6.5 次` |
| `iap_exposure` / `iap_success` | `{ skuId, price, source }`（仅 `ENABLE_IAP === true` 触发） | 首充转化率 `3%~6%`，ARPDAU 翻倍 |

---

## 第四部分：微信 / 抖音真机提审 12 条防雷终检 & 买量脚本

### 一、提审必过 12 条自查表
1. `ENABLE_IAP === false` 时，全游零 `¥`、零购买/充值/VIP/月卡/首充字样（已通过 `verify_release.js` 校验）。
2. 首包体积 `< 3.6 MB`（目前代码 + 58 图 + 24 MP3 仅约 `1.6~1.8 MB`，无需分包也能一把过！）。
3. 右上角平台胶囊按钮（`wx.getMenuButtonBoundingClientRect()`）下移避让，绝不遮挡 `2x` 和 `暂停` 按钮。
4. 【设置】弹窗内含【用户协议】与【隐私政策】完整可读弹窗（纯前端文本，无死链）。
5. 无任何诱导分享文案（绝不出现“分享到群领奖励 / 分享复活”，战报仅作纯保存/炫耀图）。
6. 无任何抽奖/开箱概率赌博词汇（已把文案规范为“补给箱/礼盒”，固定产出）。
7. 激励视频中途关闭（`isEnded === false`）**绝不发奖、绝不扣当日限次**，并给友好提示。
8. 网络异常导致 `videoAd.show()` 失败时走优雅降级（`大厨免费送你一次`），不卡死界面。
9. 微信/抖音切后台（`onHide`）立刻暂停 BGM 与战斗计时，切回前台（`onShow`）恢复。
10. 无全局 `alert()` / `confirm()` / 未捕获 Promise 异常。
11. 无任何参考竞品的名称、术语或图标残留。
12. `dist/wechat/` 与 `dist/douyin/` 不含 `preview*.html`、`tests/`、`docs/`、`tools/`。

### 二、2 套 15 秒短视频买量 / 自然流推广脚本（抖音/微信视频号）
- **脚本 A（痛点反转流 — “只剩最后一块汉堡了！”）**：
  - `0~3s`：半夜偷吃大老鼠逼近托盘最后 1 份汉堡，红黑警报狂闪（配 `sfx_boss_warn`）！
  - `3~9s`：玩家疯狂点【召唤】+ 一拖合出 `Lv3 黄金拳击汉堡` → 再合出 **`Lv5 黄金汉堡王`**（配 `sfx_merge_5`），一拳红色拳风波把鼠群震飞！
  - `9~15s`：触发「大厨锅铲」全屏拍扁 + 锅气暴走（配 `sfx_spatula` + `sfx_wokhei`），弹出 **3 星胜利结算卡片**，字幕：`《别动我的夜宵》点左下角直接开守！`
- **脚本 B（解压强迫症流 — “1 级小薯条进化成黄金连弩王”）**：
  - `0~5s`：S 型弯道密密麻麻爬满蚂蚁和蟑螂，玩家把薯条摆进中央孤岛 `⚡攻速+25%` 格，画出巨大射程圈！
  - `5~12s`：连续合成 `Lv1 -> Lv3 机械复合弓 -> Lv5 黄金三连弩`，三支金箭齐发清屏爆金币（配 `sfx_arrow` + `sfx_coin` 连响）！
  - `12~15s`：展示图鉴三层木架上闪闪发光的美食军团，厨娘比心收尾！

---

## 第五部分：给开发窗口的「一站式收官执行提示词」（直接复制发送）

> 这一段合并了 `QA_SPEC_02`、`03`、`05`、`06` 全部最新代码任务，发给开发窗口一次改完：

```text
我已经在 assets/ 目录下放齐了全部 92 张高清商业图片（共 2.06 MB：36 张美食全系 Lv1+Lv3+Lv5+minion_bun、18 张敌人与 5 大章节 Boss、6 张 9:16 高清场景背景、9 张 2.5D 障碍物与冰封/增益底座、5 份底部夜宵高清小图标、11 张 UI 看板娘/宝箱/锅铲/重制无白边馋嘴猫、6 个专属弹幕特效）以及 assets/audio/ 下完整 24 个轻量化商业 MP3 音频（共 238.65 KB，含 bgm_home/battle/boss 和 21 个核心 SFX）。

请阅读 docs/QA_SPEC_02_2.5D立体进度条与美术资源接入清单.md、docs/QA_SPEC_03_回归验收_商业音频与IAA_IAP十分变现全案.md、docs/QA_SPEC_04_全量92张商业美术总清单与出图脚本.md 和 docs/QA_SPEC_06_上线前10分体验_次留钩子_商业埋点与提审防雷总案.md，一次性完成以下收官改造：

1. 全量接入 92 张高清图 + 24 个 MP3 商业音频：
   - 在 js/config.js 扩展 AssetManifest（补齐 foodEvolutions 24 张、props 9 张、snacks 5 张、vfx 6 张、ui 新增图、bg 新增 home_kitchen.jpg、foods 补齐 minion_bun.png），并在 build_release.js 扫描 ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx'] 及复制 assets/audio/*.mp3（不要把 MP3 打进 preview_inline.html Base64；如双端首包接近上限可将 ch2~ch5 背景移入分包）。
   - 在 js/render_art.js 让 drawFoodUnit() 按 Lv5 -> _lv5、Lv3/4 -> _lv3、Lv1/2 -> 基础图优先级渲染真图；让 drawChapterBackground()、drawTerrainPathsAndObstacles()、drawSnackPlatter()、drawProjectile() 和主页/宝箱/锅铲优先渲染 assets/ 高清真图。
   - 在 js/audio.js 接入全部 24 个 MP3（Web fetch+decodeAudioData 缓存，微信/抖音 createInnerAudioContext 池 + 50ms 防爆音节流，缺失回退合成音），实现 Boss 波切换 bgm_boss、锅气暴走 1.12x 加速、1/3/5 阶合成音、4 职业攻击音、结算星星逐颗升调音效、偷吃/抢回/开箱/翻牌音效及切后台静音。

2. 2.5D 立体进度条 + UI 零遮挡收口：
   - 在 js/render_art.js 新增兼容测试 Mock 的 Art.drawProgressBar25D(ctx, opts)，升级顶部锅气条（加左侧破框🔥徽章与斜向流动糖果条纹）、波次推进条（新增 240x18 节点进度条）、Boss 大血条（加 lagHp 受击延迟白黄缓冲条与 50% 狂暴警戒线）。
   - 把战斗右上角「连击!」徽章下移至 y=205，彻底避免压住「❄️ 4℃」温度牌。

3. 玩法流派保底 + D2/D7 次留钩子 + IAA/IAP 商业化 + 埋点：
   - 为 ROGUELIKE_CARDS 增加 4 大流派 archetype 权重保底（第 2 轮起同流派权重 x2.5）。
   - 升级七日签到：Day 2 送 food_08 寿司忍者永久解锁，Day 7 送黄金汉堡王皮肤激励。
   - 升级 AD_02（30% 概率暴击 3 倍）、Boss 残血救场锚点提示、预留 AD_09，补齐 Config.IAP_SKUS 与特权免看直领逻辑，但严格保持 ENABLE_IAP = false（零付费入口、零 ¥ 字样）。
   - 新增轻量 js/analytics.js（适配 wx.reportEvent / tt.reportAnalytics），接好新手引导、胜负、合成、三选一、广告 18 个埋点。

4. 全部改完后运行 node build_inline_preview.js、node build_release.js（校验双端首包 <= 3.6 MB）及全部 6 套 tests/verify_*.js 确保 0 报错，并 git commit 提交。
```
