# 《别动我的夜宵》V8.0 全角色 5 皮肤系统 + 战场精致化重构方案（QA_SPEC_11）

> **定位**：QA / 美术 / 商业化策划窗口交付给 **开发窗口** 的 V8.0 终极品质与变现深化规范。  
> **目标**：彻底解决你实机截图中暴露的「**鸡蛋障碍物无意义且挡路、餐盘格压在冰箱左右门框上、木桌与路线衔接粗糙、文字横幅遮挡角色**」问题，并全面上线 **全 18 美食 × 5 皮肤（90 套） + 全 32 坏蛋 × 5 皮肤（160 套）**，每款皮肤均带 **专属属性特效、独立光环/头饰/外观、专属音效（`sfx_skin_*` / `sfx_eskin_*`）**，支持 **看广告免费解锁（`ENABLE_IAP=false` 首发完美跑通）+ 未来充钱直购（`ENABLE_IAP=true` 一键解锁）**。

---

## 一、本轮新增磁盘资产清单（开发窗口直接接线，0 闲置）

### 1. 新增 10 条专属音效（`assets/audio/`，总计 75 轨）
- 美食皮肤攻击/装备音效：`sfx_skin_neon.mp3`（霓虹电音）、`sfx_skin_frost.mp3`（极寒冰晶）、`sfx_skin_dragon.mp3`（祥龙锣鼓）、`sfx_skin_galaxy.mp3`（星河竖琴）、`sfx_skin_equip.mp3`（换装华丽音效）
- 坏蛋皮肤登场/击破音效：`sfx_eskin_pirate.mp3`（海盗哨币）、`sfx_eskin_ninja.mp3`（忍者烟雾）、`sfx_eskin_wealth.mp3`（财神洒币）、`sfx_eskin_mecha.mp3`（机甲金属）
- 赏金障碍物击碎音效：`sfx_prop_break.mp3`（木箱/蛋盒爆碎 + 爆金币）

### 2. 新增 24 张商业高清皮肤与战场精修贴图
- `assets/skins/`（12 张）：
  - 招牌美食全套独立皮肤：`skin_food_01_neon/frost/dragon/galaxy.png`、`skin_food_02_neon/frost/dragon/galaxy.png`
  - 招牌坏蛋全套独立皮肤：`skin_enemy_rat_pirate/ninja/wealth/mecha.png`
  - 全 32 坏蛋通用可穿戴头饰：`hat_pirate.png`、`hat_ninja.png`、`hat_wealth.png`、`hat_mecha.png`
- `assets/vfx/`（4 张）：全角色通用皮肤流光底座/环绕特效 `vfx_skin_aura_neon/frost/dragon/galaxy.png`
- `assets/props/`（3 张）：`prop_breakable_egg.png`（发光赏金蛋盒）、`prop_snack_dome.png`（玻璃夜宵防偷罩）、`prop_end_arch.png`（路线终点木金拱门）
- `assets/ui/`（1 张）：`ui_wardrobe_stage.png`（皮肤衣橱专属聚光展台）

---

## 二、战场精致化重构（彻底消灭“玩法粗糙感”）

1. **所有餐盘/格子严格约束在冰箱中庭内框（禁止压到左右冰箱门！）**
   - 修改 `js/config.js` 战场布局坐标：第 1 章及通用 4×3 阵地盘坐标严格约束在 `x ∈ [152, 598]`（单列宽度收窄至紧凑精致比例），左右冰箱门架（牛奶盒、果酱瓶、蛋托背景画）完整让出，**绝不再出现任何悬浮锁格或盘子压在门框牛奶上的穿帮现象！**
2. **「鸡蛋/障碍物」赋予真实可交互玩法（赏金蛋盒机制）**
   - 在 `js/engine.js` 将障碍物升级为 **可击碎赏金道具（Breakable Bounty Prop）**：
     - 取消“无意义摆个静物蛋盒占着第3排第1个盘子”的设定；第 1 关新手教学保持清爽纯正 8 盘+清晰路径，**不乱塞迷惑障碍物**；
     - 在第 2 关及后续策略关出现 `prop_breakable_egg`（赏金蛋盒）时，头顶显示迷你血条 + 脉冲小锤提示「`敲碎+80币`」；
     - **玩家可直接点击蛋盒（每次点击扣血+飞金星）或由附近美食顺带攻击**，击碎时播放 `sfx_prop_break.mp3`，炸出 `+80金币` 并**当场解锁该格成为可用强力餐盘**，真正把障碍物变成爽点！
3. **路线终点与底部夜宵托盘无缝咬合 + 玻璃保鲜罩**
   - 路线最底端出口放置 `prop_end_arch.png`（食神守夜小拱门），让蛇形路线自然收口于底部夜宵木桌正上方；
   - 底部 5 份受保护夜宵每份扣上通透反光的 `prop_snack_dome.png` 玻璃罩；怪物偷吃时玻璃罩碎裂飞散，抢回时罩子重新扣上闪光。
4. **波次横幅 & 教学气泡零遮挡**
   - 「冰箱保卫战开始！先守住这一波」横幅上移至顶部 HUD 下方纯净空隙（`y = 156`，高度压缩至 `42px`），**绝不挡住第 1 排汉堡队长的脸**；
   - 「花50金币召唤伙伴 ↓」气泡放在底部「召唤美食」按钮正上方（`x = 135, y = 1072`），**绝不压住木质夜宵托盘**。

---

## 三、全角色 5 皮肤系统（18 美食 × 5 + 32 坏蛋 × 5 = 250 套皮肤体验）

### 1. 美食军团 5 款皮肤（`Config.FOOD_SKIN_THEMES`）
| 皮肤 ID | 名称 | 战斗专属效果 | 专属特效 & 音效 | 获取方式（双态合规） |
| :--- | :--- | :--- | :--- | :--- |
| `default` | 招牌原味 | 基础标准属性 | 原生子弹与音效 | 角色解锁自带 |
| `neon` | 霓虹夜市 | 攻速 +12%，子弹带感电连击微伤 | `vfx_skin_aura_neon` + 青紫霓虹拖尾 + `sfx_skin_neon` | 看广告 3 次 (`AD_10`) / 碎片×5 / (IAP: ¥6) |
| `frost` | 极寒霜糖 | 攻击 +10%，命中附带 15% 减速 1.5s | `vfx_skin_aura_frost` + 冰晶碎裂 + `sfx_skin_frost` | 看广告 5 次 (`AD_10`) / 碎片×8 / (IAP: ¥12) |
| `dragon` | 国潮祥龙 | 暴击率 +10%，暴击伤害 +25% | `vfx_skin_aura_dragon` + 金红龙焰 + `sfx_skin_dragon` | 看广告 8 次 (`AD_10`) / 碎片×12 / (IAP: ¥18) |
| `galaxy` | 星河厨神 | 攻击 +18%，每 5 次攻击触发星河爆裂 & 锅气+3 | `vfx_skin_aura_galaxy` + 七彩星尘光环 + `sfx_skin_galaxy` | 看广告 12 次 (`AD_10`) / 碎片×20 / (IAP: ¥30) |

### 2. 坏蛋军团 5 款赏金皮肤（`Config.ENEMY_SKIN_THEMES`）
> **趣味玩法设计**：玩家可在图鉴里给坏蛋军团换装！换上炫酷坏蛋皮肤后，战斗里出现的对应坏蛋会**戴上对应头饰/换装、带专属出场/击飞音效，并且掉落更多金币与皮肤碎片**！
| 皮肤 ID | 名称 | 赏金增益 & 趣味效果 | 专属视觉 & 音效 | 获取方式（双态合规） |
| :--- | :--- | :--- | :--- | :--- |
| `default` | 街头馋鬼 | 标准掉落 | 原生造型 | 默认拥有 |
| `pirate` | 海盗船长 | 击退掉落金币 +15% | `hat_pirate`（老鼠用 `skin_enemy_rat_pirate`）+ `sfx_eskin_pirate` | 看广告 2 次 (`AD_10`) / 碎片×4 / (IAP: ¥6) |
| `ninja` | 暗夜忍者 | 击退掉落金币 +20%，击飞带忍法烟雾弹 | `hat_ninja`（老鼠用 `skin_enemy_rat_ninja`）+ `sfx_eskin_ninja` | 看广告 4 次 (`AD_10`) / 碎片×6 / (IAP: ¥12) |
| `wealth` | 财神大盗 | 击退掉落金币 +35%，15%概率掉皮肤碎片 | `hat_wealth`（老鼠用 `skin_enemy_rat_wealth`）+ `sfx_eskin_wealth` | 看广告 7 次 (`AD_10`) / 碎片×10 / (IAP: ¥18) |
| `mecha` | 机甲大王 | 击退掉落金币 +45%，受击火花四溅 & 碎裂 | `hat_mecha`（老鼠用 `skin_enemy_rat_mecha`）+ `sfx_eskin_mecha` | 看广告 10 次 (`AD_10`) / 碎片×16 / (IAP: ¥30) |

### 3. 存档、衣橱 UI 与合规控制
- `js/storage.js`：新增 `save.foodSkins = { unlocked: {}, equipped: {}, adProgress: {} }` 与 `save.enemySkins = { unlocked: {}, equipped: {}, adProgress: {} }`，提供 `equipFoodSkin` / `equipEnemySkin` / `advanceSkinAdUnlock` / `buySkinWithShards` / `unlockSkinByIap`。
- `js/renderer.js`（`CODEX` 页升级为「图鉴与皮肤衣橱」）：
  - 顶部双 Tab：**【美食军团(18)】 / 【坏蛋赏金(32)】**；
  - 点击任意美食或坏蛋进入 **「皮肤衣橱」弹窗**：上方 `ui_wardrobe_stage` 聚光展台实时动态展示当前选中皮肤（点击角色可试听该皮肤专属动作与音效 `sfx_skin_*` / `sfx_eskin_*`），下方 5 个横排皮肤切换卡展示属性加成、特效、音效，底部按钮严格遵循 **`ENABLE_IAP === false` 隐藏一切 ¥ 价格**（只显示 `🎬 看广告进度 (X/Y)` 与 `碎片兑换`）；当 `ENABLE_IAP === true` 时自动多出一键直购按钮。
- `js/config.js` & `build_release.js`：全部 24 张 V8 新图 + 10 条 V8 新音效注册并归入 `subpackages/hero_evo/`，保持微信/抖音主包 **`<= 2.35 MB`**。
- 新增 `tests/verify_v8_skins_battle.js`：自动校验 18×5 美食皮肤、32×5 坏蛋皮肤、战斗属性/音效/特效接线、`ENABLE_IAP=false/true` 双态合规、赏金蛋盒敲碎爆金币解锁格子、餐盘坐标 `140 <= x <= 610` 零门框穿帮！
