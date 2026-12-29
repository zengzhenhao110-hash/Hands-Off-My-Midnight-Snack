# 《别动我的夜宵》V7.0 十分满分终极冲刺手册（QA_SPEC_10）

> **当前版本真实评分**：**8.8 / 10**（13/13 自动化测试全绿 + 首页国潮大改成功 + 输出王 C 位与排行榜结构已上线）。  
> **本轮 V7.0 目标**：把你截图指出的 **7 个体验与视觉扣分点** 一次性修到 **10 / 10 满分**，并同步把 **5 首全新章节 BGM（凑齐 12 首）+ 16 张图文奖励/高对比箭头/留声机素材** 全部接入游戏。

---

## 一、本轮新增磁盘资产（开发窗口直接接线，0 闲置）

### 1. 新增 5 首全新章节 BGM（`assets/audio/`，总计 12 首 BGM + 53 首 SFX = 65 轨）
| 文件名 | 风格 | 对应章节 / 场景 |
| :--- | :--- | :--- |
| `bgm_ch1_fridge.mp3` | 午夜冰箱轻爵士风铃 | 第 1 章 冰箱保卫战 |
| `bgm_ch3_table.mp3` | 暖灯餐桌波萨诺瓦 | 第 3 章 餐桌守卫战 |
| `bgm_ch5_izakaya.mp3` | 深夜食堂三味线五声调 | 第 5 章 深夜食堂 |
| `bgm_ch7_market.mp3` | 霓虹夜市欢快国潮电音 | 第 7 章 霓虹夜市街 |
| `bgm_ch8_hotpot.mp3` | 御膳火锅宫燃情鼓点 | 第 8 章 御膳火锅宫 |
| （已有 7 首） | `bgm_home`, `bgm_battle`, `bgm_boss`, `bgm_ch2_stove`, `bgm_ch4_night`, `bgm_ch6_bbq`, `bgm_endless` | 首页/通用/第2,4,6章/首领/无尽 |

### 2. 新增/升级 16 张高清 UI 与图文奖励素材（`assets/ui/`）
| 文件名 | 用途 |
| :--- | :--- |
| `ui_btn_arrow_left.png` / `ui_btn_arrow_right.png` | **全新高对比版本**（朱红底+粗黑边亮奶白大箭头 `◀`/`▶`，彻底解决第2张图箭头看不清问题） |
| `ui_reward_slot_normal.png` / `ui_reward_slot_gold.png` | 通用木框/皇室金框奖励卡底板（九宫格，用于七日签到、成就、每日、离线、集市、开箱） |
| `icon_reward_coins_s.png` / `icon_reward_coins_l.png` | 小堆金币 / 满箱金币山（配文字 `×120`、`×300`） |
| `icon_reward_ticket.png` | 召唤券卷轴图标（配 `×2`、`×3`） |
| `icon_reward_ingredients.png` | 满篮深夜食材图标（配 `×12`、`×15`） |
| `icon_reward_shards.png` | 皮肤结晶碎片图标（配 `×4`、`×5`） |
| `icon_reward_skin_burger.png` | 第 7 天黄金汉堡王皮肤专属徽章 |
| `icon_reward_title_badge.png` | 成就荣誉称号勋章 |
| `icon_music_jukebox.png` | 首页「深夜留声机」切歌按钮图标 |
| `ui_bgm_bar_frame.png` | 留声机切歌弹窗木牌条底框 |
| `ui_mascot_cushion.png` | 馋嘴猫专属红金刺绣软垫底座（不与其他 UI 冲突） |
| `ui_dps_level_tag.png` | 美食输出榜「按关卡显示」木纹标签条 |
| `icon_tip_bulb.png` | 小厨娘/馋嘴猫攻略气泡小灯泡图标 |

---

## 二、7 大痛点精准手术改造（按优先级逐条落地）

### 1. 首页做减法：去花里胡哨 + 零重合排版 + 高对比可读性
- **砍掉刺眼大放射线**：`js/renderer.js` `_renderHome` **移除全屏旋转的 `Art.drawSunburst(ctx, 375, 520, 560, ...)`**！只保留 C 位输出王脚下柔和呼吸聚光灯 + 6 颗缓缓飘升的小金粒，画面瞬间高级耐看。
- **高对比左右切章箭头 & 侧边方牌文字**：
  - 换上新版 `ui_btn_arrow_left` / `ui_btn_arrow_right`（绘制尺寸 `68×68`），点击切换超清晰；
  - 左侧 `补给` / `关卡/宝箱` 与右侧 `无尽` / `排行`（`ui_btn_wood_sq` 深木底）文字颜色改为 **亮奶白 `#FFFBEB` + 深棕描边 `#3B1F0E` (3.5px)**，下方配半透明深木名牌条，彻底消灭深木底配暗字看不清的问题。
- **彻底解决小猫与其他元素建模重合**：
  - 严格规划首页坐标间距（所有可点框间隔 `>= 18px`）：
    - 右上：**小厨娘** 站在 `cx=664, cy=358`（含说话气泡）；
    - 右中：保留 **无尽 (`y=486..556`)**、**排行 (`y=564..634`)**；
    - **左下展台旁（`cx=86, cy=696`）或正右下方独立软垫**：把 **馋嘴猫 + `ui_mascot_cushion`** 移到 **左下方独立空间 `cx=82, cy=686`**（左侧上方只有 `补给(y=340..442)` 与 `关卡/宝箱(y=456..558)`，下方 `y=620..760` 完全空旷！），**100% 告别与排行按钮、输出王横幅重叠！**
    - 中下：**输出王横幅** 居中 `x=145, y=714, w=460, h=46`，左右留足空白。

### 2. 首页「1~8 章全屏背景图」真正随章节切换
- 在 `js/renderer.js` `_renderHome` 中，不再永远画死 `home_lobby_vip.jpg`：
  - `var chBgKey = chCfg.bgKey || 'home_lobby_vip';`（第1章用 `ch1_fridge`、第2章 `ch2_stove`、第3章 `ch3_table`、第4章 `ch4_locker`、第5章 `ch5_izakaya`、第6章 `ch6_bbq_stall`、第7章 `ch7_night_market`、第8章 `ch8_hotpot_palace`）；
  - 切章 `< >` 时用 `state.chapterFade` 做 `0.3s` 丝滑交叉淡入，并在背景上叠加一层极淡暖酒馆暗角框（`rgba(32, 16, 8, 0.28)`）保证前景 UI 清晰突出——**切换第 1~8 章时整张首页大背景 + 中央圆形沙盘 + 通缉 Boss 全套联动变身！**

### 3. 12 首背景音乐 + 「深夜留声机」自由切歌
- `js/audio.js`：
  - 把新增 5 首 `bgm_ch1_fridge`, `bgm_ch3_table`, `bgm_ch5_izakaya`, `bgm_ch7_market`, `bgm_ch8_hotpot` 加入 `ALL_TRACKS`；
  - `setBgmMode(mode, chapterId)` 与 `getTargetBgmTrack()` 支持按章节自动匹配对应 BGM（首页切章或进第 1~8 章战斗自动切曲）；
  - 存档 `save.settings.bgmTrack` 支持 `'auto'` 或指定曲目 ID（共 12 首中文歌名列表），点击首页顶部设置旁新增的 **留声机按钮 (`icon_music_jukebox`)** 弹出切歌面板（用 `ui_bgm_bar_frame` 绘制），玩家可随时试听切换 12 首 BGM！

### 4. 全站奖励「图标+数值」卡片化（消灭纯文字白框）
- 在 `js/render_art.js` 新增通用 `Art.drawRewardSlot(ctx, x, y, w, h, opts)`：
  - 底板用 `ui_reward_slot_normal`（第7天/大奖用 `ui_reward_slot_gold`）九宫格绘制；
  - 中间绘制对应真实插画图标（`icon_reward_coins_s/l`、`icon_reward_ticket`、`icon_reward_ingredients`、`icon_reward_shards`、`food_08`、`icon_reward_skin_burger`、`icon_reward_title_badge`）；
  - 下方清晰标出短数值（如 `×120`、`×12`、`永久解锁`），彻底告别“第1天 金币×120+券×2”纯文字白方框！
- 同步应用到：**七日守夜签到 (`_renderSigninModal`)、每日菜单 (`_renderDaily`)、成就 (`_renderAchieveModal`)、离线收益 (`_renderOfflineModal`)、夜宵集市 (`_renderShop`)、战后结算 (`_renderResultModal`)**。

### 5. 小厨娘 & 馋嘴猫「点击交互 + 防重复攻略百科」
- `js/renderer.js` 为小厨娘增加 `btn_home_chef` 热区，为馋嘴猫增加 `btn_home_cat` 热区；
- `js/main.js` 实现 **不重复洗牌池（Shuffle Bag）**（同一轮不连续出现同一句）：
  - **小厨娘 16 条实战攻略**：涵盖“前3关优先把汉堡合到2级再抽卡”、“4次召唤必出同款保底”、“把主力拖到暴击格/射程格”、“锅气留到第5波Boss一起放”、“双射手/双法师触发夜宵羁绊”、“看5次广告白拿免广快通券”等干货；点击时切换 `chef_girl_happy` / `chef_girl_cheer` 并弹出带 `icon_tip_bulb` 的气泡；
  - **馋嘴猫 14 条 Boss 弱点与趣味彩蛋**：涵盖“第10关偷吃大老鼠怕减速+锅铲”、“第20关铁甲蟑螂先破盾”、“第40关苍蝇王需薯条/奶茶对空”、“第80关美食魔王会吐墨遮挡，备好火锅清屏”等，每次点击播可爱音效与弹性压扁回弹。

### 6. 美食输出展示榜升级「明确显示：第几关输出多少」
- `js/storage.js` 在 `recordBattleStats(summary)` 中额外写入 `save.levelDpsHistory`（保留最近 20 条记录：`{ levelId, mode, title, totalDmg, mvpId, mvpName, mvpDmg, breakdown, win, ts }`）；
- `js/renderer.js` `_renderDpsModal` 升级为 **3 个可切换标签页**：
  1. **【关卡输出】**（默认高亮）：用 `ui_dps_level_tag` 列出每场战斗记录，清晰写明 **`第2关 合成之夜 · 胜 · 总输出 18,450 · 输出王: 薯条射手(9,200)`**，点击展开或直接下方列出该关前3名美食伤害条；
  2. **【历史总输出】** + **【上局输出】**：若玩家刚开档还没打过，底部友好展示出战队列基础秒伤预估（`基础秒伤参考`），不再是一张空白卷轴！
- 首页输出王横幅同步显示最近一场战绩或累计王牌：`🔥 第1关 输出王: 汉堡队长 (1,280伤) [输出榜 ▶]`。

### 7. 主包瘦身与 10/10 自动化门禁（`tests/verify_v7_perfection.js`）
- `build_release.js` 将除 `bgm_home.mp3` 外的 11 首 BGM 与第 2~8 章背景图自动归入 `subpackages/chapter_expand/`，确保微信/抖音 **主包体积压回 `<= 2.35 MB`**（总包仍保持分包架构流畅加载）；
- 新增 `tests/verify_v7_perfection.js` 自动校验：
  1. 首页全部 10+ 交互框 **AABB 碰撞重叠为 0**；
  2. 12 首 BGM 与留声机切歌状态机 100% 通过；
  3. 1~8 章切换时首页背景 key 8 种各不相同；
  4. 7 日签到全部 7 格均绑定真实图标而非纯文字；
  5. 小厨娘/馋嘴猫连续点击 10 次无相邻重复且覆盖攻略；
  6. `levelDpsHistory` 明确记录 `levelId` 与总输出/MVP 输出；
  7. 299 张图 + 65 首音频 100% 接线、0 闲置、`ENABLE_IAP = false` 合规。
