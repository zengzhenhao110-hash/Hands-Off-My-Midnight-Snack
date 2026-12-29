# 《别动我的夜宵》V2.0 豪华“零疲劳”扩充包：新美食、新怪物、新路线、新动画、新音效总案（QA_SPEC_07）

> **文档定位**：本案为《别动我的夜宵（Hands Off My Midnight Snack）》V2.0 内容与表现力全面升级总执行单。所有 **80 张全新商业 HD 图像** 与 **20 首全新差异化 MP3 音频** 已全部生成、质检并落盘至 `assets/`，开发窗口只需严格按本规范接入配置、渲染状态机、路线机关、分包打包脚本与音频路由即可达到 **全维度 10/10 零审美疲劳** 品质。
>
> **合规红线**：
> 1. 个人主体首发严守 `ENABLE_IAP = false`（界面零 `¥`/VIP/充值/购买入口）。
> 2. 100% 原创夜宵题材，严禁出现任何竞品词（`植物`/`僵尸`/`暴走植物园`/`阳光`/`花园`）与违规诱导词。
> 3. 严格保持 UMD + `NightSnack` 命名空间，不引入 ESM `import/export`，兼容微信小游戏（`wx`）、抖音小游戏（`tt`）与浏览器三端。

---

## 一、全量 216 商业资产实测清点（172 图 + 44 音频）

| 目录 | 文件数 | 实测总体积 | 本次新增数 | 说明 |
| :--- | :---: | :---: | :---: | :--- |
| `assets/foods/` | **69** | 1,461.69 KB | **+32** | 原37张 + 新6英雄Lv1/Lv3/Lv5(18) + 2召唤物 + 主力6英雄Lv2/Lv4(12) |
| `assets/enemies/` | **34** | 545.82 KB | **+16** | 原18张 + 12新机制小怪 + 4新章/隐藏首领 |
| `assets/bg/` | **10** | 936.96 KB | **+4** | 原6张 + 第6~8章与无尽天台(`750×1334` 渐进JPG) |
| `assets/props/` | **21** | 352.28 KB | **+12** | 原9张 + 6新章2.5D障碍物 + 4机关地砖 + 2战术底座 |
| `assets/vfx/` | **18** | 292.82 KB | **+12** | 原6张 + 10专属弹道/大招 + 2商业爆裂/升星光环 |
| `assets/snacks/` | **9** | 104.88 KB | **+4** | 原5张 + 第6~8章底部托盘4款夜宵图标 |
| `assets/ui/` | **11** | 202.43 KB | 0 | 已有商业UI全套（看板娘3态、锅铲、补给箱、星级箱、馋嘴猫等） |
| `assets/audio/` | **44** | 516.34 KB | **+20** | 原24首 + 4新BGM + 16全差异化武器/怪物/机关SFX |
| **合计** | **216** | **4,413.22 KB (4.31 MB)** | **+100** | **全部完成透明抠图/量化压缩与拼图质检** |

---

## 二、微信 / 抖音 4MB 首包安全分包方案（主包 ≤ 2.15 MB）

由于全部 216 个媒体文件（4.31 MB）+ JS 代码（~0.33 MB）总计约 `4.64 MB`，直接打入单包会触碰微信/抖音小游戏 **4MB 首包上限**。必须通过分包机制将主包压至 **`~2.10 MB`**：

### 2.1 分包目录规划
1. **主包（Main Package，≤ 2.15 MB）**：
   - 全部 `js/*.js`、`game.js`、`game.json`、`project.config.json`
   - `assets/ui/*`、`assets/snacks/*`、`assets/vfx/*`
   - `assets/bg/home_kitchen.jpg`、`ch1_fridge.jpg`、`ch2_stove.jpg`
   - `assets/foods/food_01..18.png`（所有 Lv1 基础形态 + `minion_*.png`）
   - `assets/enemies/` 第1~3章基础怪与 `boss_rat/cockroach/cat.png`
   - `assets/props/` 第1~3章障碍与基础底座
   - `assets/audio/` 核心 BGM（`bgm_home/battle/boss.mp3`）与高频基础 SFX
2. **分包 1：`subpackages/hero_evo/`（~0.85 MB，进战斗/图鉴按需预加载）**：
   - `food_01_lv2..food_06_lv4.png`（12张逐级形态）
   - `food_01_lv3..food_18_lv5.png`（全部 Lv3/Lv5 进化形态）
   - 对应 `game.js` 空入口文件（微信/抖音分包要求每个 subpackage 目录下有 `game.js`）
3. **分包 2：`subpackages/chapter_expand/`（~1.55 MB，进入第4~8章或无尽模式时加载）**：
   - `ch3_table.jpg`~`ch8_hotpot_palace.jpg`、`bg_endless_rooftop.jpg`
   - 第4~8章障碍物/机关地块（`prop_bbq_grill..slot_buff_range.png`）
   - 12新机制小怪 + `boss_fly/raccoon/dog/seagull/octopus/gourmet_king.png`
   - `bgm_ch2_stove/ch4_night/ch6_bbq/endless.mp3`

### 2.2 `game.json` 分包配置模板与 `build_release.js` 改造要求
```json
{
  "deviceOrientation": "portrait",
  "subpackages": [
    { "name": "hero_evo", "root": "subpackages/hero_evo/" },
    { "name": "chapter_expand", "root": "subpackages/chapter_expand/" }
  ]
}
```
- `js/assets.js` 增加 `Assets.loadSubpackage(name)`：微信端调 `wx.loadSubpackage`，抖音端调 `tt.loadSubpackage`，Web 端直接 `Promise.resolve()` 并发加载对应路径。
- `build_release.js` 自动按上述规则将资源分发至 `dist/{wechat,douyin}/assets/` 与 `dist/{wechat,douyin}/subpackages/`，并在构建末尾校验 **主包总大小 < 3.6 MB**（预期 ~2.1 MB）。

---

## 三、6 大新美食英雄 + 2 召唤物 + 主力 6 美食逐级进化体系

### 3.1 6 位全新夜宵美食英雄（`assets/foods/food_13..18`）

| ID | 名称 | 定位 | Lv1→Lv3→Lv5 进化名 | 基础攻/攻速/射程 | 核心机制与大招 | 专属贴图与音画 |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `food_13` | **麻辣小龙虾** | 破甲近战 | 小龙虾→铁甲红螯将→黄金帝王螯神 | 16 / 1.1 / 195 | 双钳剪击附带 **破甲20%**；每12秒召唤2只 `minion_shrimp.png` 虾兵冲锋阻敌 | `proj_claw_snap.png` + `sfx_claw_snap.mp3` |
| `food_14` | **烤冷面卷** | 穿透回旋 | 烤冷面→铁板卷王→黄金神厨冷面尊 | 13 / 0.95 / 330 | 发射 **回旋烤冷面飞盘**，去程与回程各穿透造成 85% 伤害；命中热油格触发额外灼烧 | `proj_noodle_boom.png` + `sfx_sizzle_grill.mp3` |
| `food_15` | **羊肉串侠** | 扇形连射 | 羊肉串→孜然双枪串→黄金烧烤大帝 | 8×3 / 1.35 / 340 | 每次攻击扇形射出 **3根燃烧竹签**（Lv3起变5根），暴击时附带孜然灼烧 | `proj_skewer_flame.png` + `sfx_skewer_whoosh.mp3` |
| `food_16` | **臭豆腐炼金师** | 毒雾范围 | 臭豆腐→秘制卤汁师→黄金百味毒尊 | 11 / 0.85 / 300 | 投掷发酵毒雾瓶，落地生成持续 **3.5秒毒雾区**（每秒真实伤害+易伤15%） | `proj_tofu_cloud.png` + `sfx_bubble_poison.mp3` |
| `food_17` | **冰粉精灵** | 折射控场 | 冰粉→水晶冰粉姬→黄金琉璃冰后 | 10 / 1.0 / 335 | 冰晶弹命中后 **折射弹跳2次**（Lv5弹跳4次），每次减速35%且18%概率冰冻1秒 | `proj_ice_shard.png` + `sfx_ice_chime.mp3` |
| `food_18` | **烤生蚝巨炮** | 蓄力激光 | 生蚝→珍珠电弧蚝→黄金深海炮皇 | 46 / 0.45 / 440 | 蓄力后发射 **贯通全列高能蒜蓉激光**，对 Boss 与护盾怪额外造成 45% 伤害 | `proj_oyster_beam.png` + `sfx_laser_charge.mp3` |

- **2 个全新召唤物（`assets/foods/`）**：
  - `minion_shrimp.png`：小龙虾召唤的迷你虾兵，沿敌人路线逆向冲锋，碰撞造成范围击退与破甲。
  - `minion_brazier.png`：炭火烤炉图腾（可由肉鸽卡或锅气触发放置），每 2 秒向周围 180px 敌人喷射火星并提升邻格美食 +12% 攻击力。

### 3.2 主力 6 美食（`food_01..06`）实现 Lv1 → Lv2 → Lv3 → Lv4 → Lv5 **五阶全独立模型**
已补齐 `food_01_lv2/lv4` ~ `food_06_lv2/lv4` 共 12 张 PNG。`renderer.js` 按如下精确映射取图（严禁再用相同贴图缩放充数）：
- `lv === 1` → `food_XX`
- `lv === 2` → `food_XX_lv2`（若无独立 `lv2` 贴图再回退 `food_XX` + 绿环微放大）
- `lv === 3` → `food_XX_lv3`
- `lv === 4` → `food_XX_lv4`（若无独立 `lv4` 贴图回退 `food_XX_lv3` + 紫环微放大）
- `lv >= 5` → `food_XX_lv5` + `vfx_merge_ring.png` 金光粒子常驻

### 3.3 新增 4 套夜宵羁绊 + 12 张肉鸽质变卡
- **新增 4 套羁绊（触发时播放 `sfx_synergy_boom.mp3`）**：
  1. **深夜烧烤摊**（`food_13` 小龙虾 + `food_15` 羊肉串 + `food_18` 烤生蚝）：所有灼烧与破甲伤害 +35%，击杀有 20% 概率掉落双倍金币。
  2. **夜市小吃街**（`food_14` 烤冷面 + `food_16` 臭豆腐 + `food_07` 披萨）：毒雾与回旋穿透范围 +30%，毒素可被火焰引爆。
  3. **冰镇解腻组**（`food_17` 冰粉 + `food_03` 奶茶 + `food_06` 冰淇淋）：全队减速/冰冻持续时间 +50%，对冰冻敌人暴击率 +25%。
  4. **铁板双绝**（`food_14` 烤冷面 + `food_04` 包子）：冷面每命中 5 次，自动召唤 1 个小笼包或虾兵护卫。
- **12 张肉鸽质变卡**（配合 `sfx_card_flip.mp3`）：含“羊肉串5签齐射”、“臭豆腐毒雾翻倍”、“生蚝激光变宽50%”、“小龙虾召唤双虾兵”、“冰粉冰晶4连折射”、“热油地砖全场引燃”、“炭火烤炉图腾降临”等。

---

## 四、12 新机制小怪 + 4 新章/隐藏首领（`assets/enemies/`）

| ID | 名称 | 特性标签 | 专属行为机制 | 推荐克制 |
| :--- | :--- | :--- | :--- | :--- |
| `gecko` | **壁虎攀墙贼** | 绕边潜行 | 贴边缘高闪避行进，仅在进入 160px 内或受冰冻/毒雾显形 | `food_16` 毒雾 / `food_17` 冰粉 |
| `pigeon` | **广场胖鸽子** | 低空掠夺 | 飞行单位，被击退前若贴近美食会短暂停火骚扰 1 秒 | `food_02` 薯条 / `food_15` 羊肉串 |
| `stray_dog` | **贪吃大黄狗** | 狂暴扑击 | 血量低于 40% 时移速 +60% 直线冲刺 | `food_06` 冰淇淋 / `food_04` 包子 |
| `moth` | **霓虹扑灯蛾** | 灯光诱饵 | 飞行且吸引周围 180px 美食优先锁定自己（嘲讽） | `food_18` 激光 / `food_07` 披萨 |
| `frog` | **跳跳偷食蛙** | 跳跃跨格 | 每走 3 秒蓄力向前跳跃 1.5 格（跳过地面陷阱），播放 `sfx_frog_boing.mp3` | `food_03` 奶茶减速 / 冰冻打断 |
| `crab_thief` | **横行钳蟹** | 锅盖格挡 | 正面拥有 **50% 格挡减伤**，受击触发 `sfx_shield_clang.mp3` | `food_13` 破甲 / `food_16` 毒雾真伤 |
| `squirrel` | **松鼠藏粮员** | 偷币疾跑 | 登场偷取玩家 20 金币并加速逃窜，击杀返还 45 金币 | `food_08` 寿司暴击秒杀 |
| `weasel` | **黄鼠狼魔术师** | 烟雾换位 | 半血时释放烟雾弹闪现向前 1 格并令周围怪短暂隐身 | 范围 AOE / 锅铲拍醒 |
| `slime_oil` | **厨房油垢怪** | 死亡分裂 | 死亡时播放 `sfx_oil_splash.mp3`，分裂为 2 只小型油滴怪 | 辣椒/冷面火属性蒸发 |
| `seagull` | **海盗海鸥** | 俯冲偷吃 | 高速空军，直飞底线夜宵托盘 | `food_02` 薯条高星 |
| `centipede` | **多节蜈蚣列车** | 护甲节段 | 拥有 3 层可剥离护甲节，每破 1 层掉落 6 金币 | `food_14` 烤冷面回旋多段 |
| `hamster_roll` | **仓鼠滚球侠** | 护盾免控 | 球盾存在期间 **免疫减速与击退**，破盾后眩晕 1.5 秒 | `food_18` 烤生蚝破盾激光 |
| `boss_dog` | **夜市霸王犬** | 第6章首领 | 啃羊腿回血 + 狂吠震晕前排 + 召唤大黄狗 | 破甲+高爆发集火 |
| `boss_seagull` | **海鸥船长** | 第7章首领 | 高空召唤海盗海鸥群 + 俯冲抢夺底部夜宵 | 对空主力+全屏锅铲 |
| `boss_octopus` | **深海章鱼大厨** | 第8章首领 | 喷射墨汁遮挡 2 个美食格视野 3 秒 + 8 触手多路压制 | 范围灼烧+激光贯通 |
| `boss_gourmet_king` | **黄金饕餮鼠王** | 无尽终极Boss | 坐芝士王座每15波登场，随机召唤前7章精英+护盾狂暴 | 全流派羁绊成型 |

---

## 五、第 6~8 章 + 无尽守夜 6×7 战略路线与动态机关（`assets/props/`）

| 章节 | 名称 | 底图 | 障碍物（`assets/props/`） | 专属动态机关地块 |
| :--- | :--- | :--- | :--- | :--- |
| **Ch6 (51~60关)** | 夜市烧烤摊 | `ch6_bbq_stall.jpg` | `prop_bbq_grill.png`, `prop_beer_crate.png` | `tile_oil_slick.png`：敌人经过移速+20%，但受到火/辣属性伤害时 **引燃爆炸造成150%真伤** |
| **Ch7 (61~70关)** | 烟火小吃街 | `ch7_night_market.jpg` | `prop_spice_rack.png`, `prop_lantern_post.png` | `tile_conveyor.png`：机械传送带，按箭头方向推挤敌人加速或绕远 |
| **Ch8 (71~80关)** | 国潮火锅城 | `ch8_hotpot_palace.jpg` | `prop_hotpot_cauldron.png`, `prop_ice_cooler.png` | `tile_teleport_a.png` → `tile_teleport_b.png`：敌人踏入蓝门瞬移至橙门（触发 `sfx_portal_warp.mp3`），形成跨区回环杀阵 |
| **无尽守夜** | 月光天台派对 | `bg_endless_rooftop.jpg` | 轮播障碍 | 每 5 波轮换地图机关组合，第15/30/45波刷 `boss_gourmet_king.png` |

- **2 个全新战术增益底座**（融入 6×7 美食可布阵格）：
  - `slot_buff_crit.png`：站位美食 **暴击率 +20%，暴击伤害 +30%**。
  - `slot_buff_range.png`：站位美食 **攻击射程 +25%，优先索敌空中与残血单位**。
- **第 6~8 章标准 6×7 路径与机关坐标（可直接写入 `CHAPTER_TERRAIN[6..8]`）**：
  - **Ch6（夜市双拐折热油路）**：路线 `[[0,1],[1,1],[1,2],[1,3],[2,3],[3,3],[3,2],[3,1],[4,1],[5,1],[5,2],[5,3],[5,4],[6,4]]`；`tile_oil_slick` 位于 `[1,2],[3,2],[5,3]`；`slot_buff_crit` 位于 `[2,2]`、`slot_buff_range` 位于 `[4,3]`。
  - **Ch7（小吃街传送带大回环）**：路线 `[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[3,3],[3,2],[3,1],[4,1],[5,1],[5,2],[5,3],[6,3]]`；`tile_conveyor` 位于 `[0,2],[3,2],[5,2]`（反向拖慢/加速）；障碍 `prop_spice_rack` `[2,0]`、`prop_lantern_post` `[4,5]`。
  - **Ch8（火锅城双路传送门杀阵）**：左路 `[[0,0],[1,0],[2,0],[2,1]]` → 踏入 `tile_teleport_a` `[2,1]` 瞬移至 `tile_teleport_b` `[4,4]` → `[5,4],[6,4]`；右路 `[[0,5],[1,5],[2,5],[3,5],[3,4],[3,3],[4,3],[5,3],[6,3]]`；中心 `slot_buff_crit` `[3,2]`、`slot_buff_range` `[1,2]`。

---

## 六、18 美食 9 大物理动画状态机 + 12 新小怪独立动态（告别统一缩放僵硬感）

严禁所有美食共用同一套“呼吸+前后晃”模板！`js/renderer.js` 必须按 `hero.animRig` 分发 9 套独立物理状态机：

| 动画 Rig ID | 适用美食 | 蓄力前摇（Windup） | 释放瞬间（Strike / Recoil） | 专属 VFX 贴图 |
| :--- | :--- | :--- | :--- | :--- |
| `rig_boxer` | 汉堡 `01`、小龙虾 `13` | `scaleX:1.18, scaleY:0.84, rot:-8°`（120ms 侧身蓄拳/张钳） | 前冲 `offsetY:-18, scaleY:1.15, rot:+12°`，双钳/拳套迸发冲击波 | `proj_claw_snap.png` / 拳风波 |
| `rig_archer` | 薯条 `02`、羊肉串 `15` | `scaleX:0.90, scaleY:1.10, rot:-6°`（150ms 后仰拉弓/架签） | 弓弦弹回震颤 `offsetY:+8, scaleX:1.12, scaleY:0.90` | `proj_fry_arrow.png` / `proj_skewer_flame.png` |
| `rig_mage` | 奶茶 `03`、冰淇淋 `06`、冰粉 `17` | 悬浮抬升 `offsetY:-10, rot:-10°`（140ms 魔杖蓄光） | 杖尖前指 `rot:+14°, scale:1.14` + 魔法波纹 | `proj_boba_pearl.png` / `proj_ice_shard.png` |
| `rig_tank` | 包子 `04` | 扎马步下沉 `scaleX:1.22, scaleY:0.78` | 盾牌震地反弹 `scaleY:1.18, offsetY:-12` + 蒸汽圆环 | 蒸汽冲击波 + `minion_bun.png` |
| `rig_pyro` | 辣椒 `05` | 鼓气膨胀 `scale:1.16` | 高频微震 `jitter ±2px` 持续喷涌火柱 | `proj_flame_wave.png` |
| `rig_spinner` | 披萨 `07`、烤冷面 `14` | 反向预摆 `rot:-35°`（100ms） | `720°` 甩出旋转飞盘 + 残影回正 | `proj_pizza_disc.png` / `proj_noodle_boom.png` |
| `rig_assassin` | 寿司 `08`、拉面 `10` | 低伏压缩 `scaleY:0.76, skewX:0.15` | 极速突刺残影 `offsetY:-24` 瞬切闪白 | `proj_sushi_slash.png` / `proj_noodle_whip.png` |
| `rig_cannon` | 榴莲 `04/12`、烤生蚝 `18` | 炮管后缩蓄能 `scaleX:1.20, scaleY:0.82`（220ms 电弧聚拢） | 重炮后坐力退移 `offsetY:+16` + 屏震 `3px` | `proj_durian_bomb.png` / `proj_oyster_beam.png` |
| `rig_alchemist` | 臭豆腐 `16`、火锅 `08`、饺子 `09`、蛋糕 `11` | 摇晃药瓶/抛起食材 `rot:±15°` | 高抛弧线投掷 `scaleY:1.16` | `proj_tofu_cloud.png` / `proj_dumpling_twin.png` |

- **12 新小怪独立行进动态**：
  - `gecko`：蛇形扭动（`rot: ±14°sin(8t)`）+ 半透明潜行态 `alpha:0.45`；
  - `frog`：静止蓄力压扁 `scaleY:0.72` → 抛物线跃起 `offsetY:-28*sin`；
  - `crab_thief`：横向左右螃蟹步位移（`offsetX: ±14*sin(5t)`）；
  - `hamster_roll`：仓鼠球高速连续自转（`rot += dt * 420°`）；
  - `pigeon`/`moth`/`seagull`：高空悬停阴影分离（阴影在地面 `y+34px`，本体上下扑翼 `±8px`）。

---

## 七、44 首商业音频全路由触发矩阵（`assets/audio/`）

### 7.1 7 首场景循环 BGM（无缝切换淡入淡出）
- `bgm_home.mp3`：主界面 / 图鉴 / 选关页
- `bgm_battle.mp3`：第 1、3、5 章常规战斗
- `bgm_ch2_stove.mp3`：第 2 章灶台战斗
- `bgm_ch4_night.mp3`：第 4、7 章深夜外卖/小吃街战斗
- `bgm_ch6_bbq.mp3`：第 6、8 章夜市烧烤/火锅城战斗
- `bgm_endless.mp3`：无尽守夜模式专属高燃BGM
- `bgm_boss.mp3`：任意章节 Boss 波或警报倒计时后切入

### 7.2 37 首差异化 SFX 路由（全局 `Audio.playSfx(key)` 强制 50ms 同音节流防爆音）
- **英雄专属攻击音**：`food_01`→`sfx_punch`、`food_02`→`sfx_arrow`、`food_03`→`sfx_magic`、`food_04/12`→`sfx_cannon`、`food_05`→`sfx_flame_roar`、`food_06/17`→`sfx_ice_chime`、`food_07`→`sfx_pizza_spin`、`food_08/10`→`sfx_blade_slash`、`food_13`→`sfx_claw_snap`、`food_14`→`sfx_sizzle_grill`、`food_15`→`sfx_skewer_whoosh`、`food_16`→`sfx_bubble_poison`、`food_18`→`sfx_laser_charge`。
- **怪物与机关音**：`frog`跳→`sfx_frog_boing`、`slime_oil`分裂/踩热油→`sfx_oil_splash`、`crab_thief`格挡→`sfx_shield_clang`、传送门→`sfx_portal_warp`。
- **反馈与爽感音**：Lv2/Lv4进阶→`sfx_evolve_tier`、Lv3→`sfx_merge_3`、Lv5→`sfx_merge_5`、连击里程碑(10/25/50)→`sfx_combo_tier`、羁绊激活→`sfx_synergy_boom`、三选一翻牌→`sfx_card_flip`、锅铲→`sfx_spatula`、锅气→`sfx_wokhei`、暴击→`sfx_crit`。

---

## 八、给开发窗口的一键复制执行提示词（Prompt V2.0）

> 将以下完整提示词直接发送给你的 **开发窗口** 即可开始编码落地：

```text
请完整读取 `d:\AI\biedongwoxiaoye\docs\QA_SPEC_07_豪华零疲劳扩充包_新美食新怪新路线新动画新音效总案.md`，我们已经在 `assets/` 下为你准备好了全部 80 张全新 HD 商业图片 + 20 首全新 MP3 音频（全库共 172 图 + 44 音频）。请分 Phase A/B 严格落地代码接入，严守 `ENABLE_IAP = false` 合规红线与 UMD (`NightSnack`) 规范：

【Phase A：资源清单、4MB 分包改造与 44 首全音频路由】
1. 扩展 `js/config.js` 的 `AssetManifest` 与 `AvailableExternalAssets`，补全全部 172 张图片（含 `food_13..18` 及其 Lv3/Lv5、`food_01..06` 的 Lv2/Lv4、`minion_shrimp/brazier`、12 新小怪+4 新首领、Ch6~Ch8 与无尽背景、12 新道具/机关地砖、12 新 VFX、4 新托盘夜宵）和 44 首 MP3。
2. 按文档第二节更新 `build_release.js` 与 `game.json` 分包模板（`subpackages/hero_evo` + `subpackages/chapter_expand`），并在 `js/assets.js` 实现 `Assets.loadSubpackage(name)`，确保微信/抖音主包体积严格控制在 2.5MB 以内。
3. 升级 `js/audio.js`，实现 7 首 BGM 按章节/模式自动切换 + 37 首全差异化 SFX 路由与 50ms 节流。

【Phase B：新美食/新怪/第6~8章机关路线 + 9大物理动画状态机】
1. 在 `js/config.js` 与 `js/engine.js` 落地 6 位新美食英雄（`food_13..18`）、2 个召唤物、4 套新夜宵羁绊、12 张肉鸽质变卡、12 新小怪独立 AI 机制与 4 新首领、以及第 6~8 章（51~80关）+ 无尽天台轮播的 `tile_oil_slick` / `tile_conveyor` / `tile_teleport_a/b` / `slot_buff_crit/range` 机关逻辑。
2. 升级 `js/renderer.js`：实现文档第六节的 9 大美食物理动画状态机（`rig_boxer/archer/mage/tank/pyro/spinner/assassin/cannon/alchemist`）与 12 新小怪独立行进动态，并接入 `vfx_crit_burst.png`、`vfx_merge_ring.png` 与全套 Lv1~Lv5 独立进化贴图。
3. 全部完成后更新/运行 `node build_inline_preview.js`、`node build_release.js` 和全套 `tests/verify_*.js` 校验零报错与主包 <= 3.6MB。
```
