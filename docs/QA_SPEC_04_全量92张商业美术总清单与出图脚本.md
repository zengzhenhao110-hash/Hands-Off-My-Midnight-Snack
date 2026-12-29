# 《别动我的夜宵》全量 92 张商业美术「里里外外」总清单与接入规范（QA_SPEC_04）

> **规划目标**：从头到脚、里里外外彻底消灭代码简笔画，把全游图库扩充至 **92 张商业级 Q 版漫画素材**（现有 `14` 张 + 新增/重制 `78` 张），同时严控微信/抖音首包总体积在 **`2.7 ~ 2.9 MB`**（远低于 `3.6 MB` 红线）。  
> **当前出图通道状态说明**：本轮实测内置 `gemini-nano-banana-3` 配额已达上限（约 `05:42` 重置），本地 `flow` MCP 在 `Nano Banana 3` 与 `Nano Banana 2.1` 均在 `99%` 卡住 180 秒超时未落盘。因此本清单已将 **全游 92 张结构、压缩红线、24 组四宫格/场景精准 Prompt 及开发窗口 `AssetManifest` 槽位代码** 全部备齐，额度恢复或收到原图即可一键切图入库。

---

## 一、全游 92 张商业美术完整盘点（现有 14 张 + 新增/重制 78 张）

| 模块分类 | 已有贴图 | 新增/重制 | 小计 | 覆盖明细 |
| :--- | :---: | :---: | :---: | :--- |
| **1. 美食军团全系** | 8 | 28 | **36** | 12 位基础（补齐 `food_06/09/10/11`）+ **全 12 位 Lv3 觉醒形态** (`food_01_lv3`~`12_lv3`) + **全 12 位 Lv5 究极金色形态** (`food_01_lv5`~`12_lv5`) |
| **2. 敌人与首领全系** | 2 | 16 | **18** | 13 种小怪/精英（补齐 `ant, elite_rat, cockroach, cat, snail, spider, mosquito, beetle, bat, hedgehog, crow`）+ **5 大章首领** (`boss_rat, boss_cockroach, boss_cat, boss_fly, boss_raccoon`) |
| **3. 场景大背景（9:16）** | 0 | 6 | **6** | `ch1_fridge.jpg` ~ `ch5_izakaya.jpg` + `home_kitchen.jpg` |
| **4. 2.5D 障碍与战略格** | 0 | 9 | **9** | `prop_milk, prop_egg, prop_pot, prop_bowl, prop_locker, prop_barrel, slot_ice_lock, slot_buff_atk, slot_buff_aspd` |
| **5. 底部夜宵 + 小弟** | 0 | 6 | **6** | `snack_burger, snack_onigiri, snack_fries, snack_milktea, snack_baozi` + `foods/minion_bun.png` |
| **6. 商业 UI & 看板娘** | 4 | 7 | **11** | 现有 `bowl_base, chef_girl, logo_title, wood_shelf` + 重制无白边 `greedy_cat` + `chef_girl_happy, chef_girl_shock, chef_spatula, supply_box, star_chest, icon_wokhei` |
| **7. 专属武器弹幕特效** | 0 | 6 | **6** | `proj_punch_wave, proj_fry_arrow, proj_boba_pearl, proj_pizza_disc, proj_sushi_slash, proj_durian_bomb` |
| **全游总计** | **14** | **78** | **92** | **外加已落盘 18 个 MP3 商业音频（`174.9 KB`）** |

---

## 二、单图像素尺寸、压缩红线与包体预算

| 资源类型 | 推荐像素尺寸 | 格式与压缩要求 | 单张上限 | 数量 | 预算合计 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| 普通角色 / 道具 / UI / 弹幕 | `256 × 256`（紧裁切留 4% 透明边） | 256 色 `FASTOCTREE` 量化透明 PNG | `<= 32 KB` | 70 | `~1.75 MB` |
| Boss / Lv5 究极形态 | `288 × 288` | 256 色量化透明 PNG | `<= 38 KB` | 17 | `~0.52 MB` |
| 9:16 竖屏场景背景 | `750 × 1334` | `JPEG quality 66~74` 优化压缩 | `<= 95 KB` | 6 | `~0.48 MB` |
| 商业音频（已落盘） | `22.05 kHz` Mono | `MP3 56~64 kbps` | `1.5~62 KB` | 18 | `0.17 MB` |
| **全游代码 + 资源总包** | — | — | — | — | **`~3.05 ~ 3.25 MB`（稳压 `3.6 MB` 红线）** |

> 若第 2~5 章背景接近上限，可在 `build_release.js` 中保持 `subpackages` 分包兜底，确保主包始终 `< 2.5 MB`。

---

## 三、24 组商业 Q 版漫画出图 Prompt（可直接丢给任意生图工具）

> **统一画风前缀（每组共用）**：  
> `2D commercial Q-version Chinese mobile game sprite sheet, thick dark-brown (#3B1F0E) comic ink outlines, crisp two-tone cel-shading, warm glossy highlights, vibrant candy colors, adorable chibi proportions. Four separate centered full-body sprites arranged cleanly in four spacious quadrants (top-left, top-right, bottom-left, bottom-right) floating with wide empty margins on a completely flat solid uniform chroma background:`

### A. 18 张 2×2 四宫格精灵表（`1:1`，每张切 4 个 = 72 个）

1. **`sheet_01`（纯洋红底 `#FF00FF`）— 第 1 章敌人**
   - TL `enemies/ant.png`：sneaky chubby dark-red chibi thief ant standing upright holding a tiny yellow cheese crumb
   - TR `enemies/elite_rat.png`：stocky gray-brown elite rat soldier wearing a silver kitchen strainer helmet and holding a silver fork
   - BL `enemies/cockroach.png`：glossy brown chibi armored cockroach warrior holding a round silver bottle-cap shield
   - BR `enemies/boss_rat.png`：big chunky gray rat boss king wearing crooked golden cheese crown, red scarf cape, holding golden fork and cheese wedge
2. **`sheet_02`（纯洋红底 `#FF00FF`）— 第 2~3 章小怪**
   - TL `enemies/cat.png`：sneaky orange stray alley cat thief leaping with mischievous grin
   - TR `enemies/snail.png`：chubby cartoon snail with thick glossy spiral shell helmet
   - BL `enemies/spider.png`：round cute sneaky purple-black kitchen spider with 6 tiny legs holding silk web
   - BR `enemies/mosquito.png`：lanky goofy flying mosquito with big aviator goggles and tiny red nose straw
3. **`sheet_03`（纯洋红底 `#FF00FF`）— 第 4~5 章小怪**
   - TL `enemies/beetle.png`：glossy dark-blue armored rhinoceros beetle warrior with shiny horn
   - TR `enemies/bat.png`：cute chubby purple night bat with big flapping ears and tiny fangs
   - BL `enemies/hedgehog.png`：round spiky chestnut hedgehog curled in dash pose with mischievous eyes
   - BR `enemies/crow.png`：slick black cartoon thief crow holding a shiny gold coin in its beak
4. **`sheet_04`（纯洋红底 `#FF00FF`）— 第 2~5 章首领 Boss**
   - TL `enemies/boss_cockroach.png`：oversized glossy dark-brown armored cockroach king wearing golden bottle-cap crown helmet and spiked carapace
   - TR `enemies/boss_cat.png`：huge chubby shadow-orange gangster cat boss wearing dark shades, golden collar, and clawed paws
   - BL `enemies/boss_fly.png`：big goofy green-black fly lord wearing aviator goggles, tiny royal cape, buzzing translucent wings
   - BR `enemies/boss_raccoon.png`：chunky bandit raccoon chef boss wearing black eye mask, striped tail, chef hat, holding big sack of snacks
5. **`sheet_05`（纯绿底 `#00FF00`）— 缺失 4 位基础美食**
   - TL `foods/food_06.png`：cute chibi double-scoop pastel sky-blue and pink ice cream cone mage holding frosty crystal star wand
   - TR `foods/food_09.png`：twin plump cream-gold Chinese dumplings standing side-by-side in red martial headbands
   - BL `foods/food_10.png`：cute chibi red ceramic ramen bowl hero with curly golden noodles, narutomaki, egg, holding wooden chopsticks
   - BR `foods/food_11.png`：cute chibi strawberry cream layer cake princess with cherry crown and pink heart wand
6. **`sheet_06`（纯洋红底 `#FF00FF`）— 第 1~3 章 2.5D 障碍物**
   - TL `props/prop_milk.png`：2.5D isometric comic blue-and-white gable-top milk carton with cute blue milk-drop emblem (no text)
   - TR `props/prop_egg.png`：2.5D isometric comic warm cardboard egg tray holding 4 glossy cream-white cartoon eggs
   - BL `props/prop_pot.png`：2.5D isometric comic glossy red enamel soup pot with transparent glass lid, twin handles, white steam curls
   - BR `props/prop_bowl.png`：2.5D isometric comic blue-and-white porcelain soup bowl obstacle filled with savory broth
7. **`sheet_07`（纯绿底 `#00FF00`）— Lv3 觉醒形态 A**
   - TL `foods/food_01_lv3.png`：Burger Captain Lv3 — tall double-patty cheeseburger hero, gold-trimmed white admiral cap, gold belt, fiery red boxing gloves
   - TR `foods/food_02_lv3.png`：Fries Archer Lv3 — deluxe gold-trimmed red fries box hero, aviator goggles, red scarf, shiny golden compound bow with 2 glowing fry arrows
   - BL `foods/food_03_lv3.png`：MilkTea Lv3 — deluxe tall cheese-foam boba cup, gold rim, twin-barrel brass boba cannon
   - BR `foods/food_04_lv3.png`：Baozi Lv3 — plump white steamed bun archmage, gold-trimmed starry purple wizard hat, crystal star staff, 2 floating mini-buns
8. **`sheet_08`（纯绿底 `#00FF00`）— Lv3 觉醒形态 B**
   - TL `foods/food_05_lv3.png`：Chili Lv3 — armored hot-sauce hero wearing cool shades, twin fuel tanks, metal flamethrower nozzle with fire burst
   - TR `foods/food_06_lv3.png`：Ice Cream Lv3 — triple-scoop crystal sundae mage wearing ice tiara, dual frost staff
   - BL `foods/food_07_lv3.png`：Pizza Lv3 — deluxe supreme pepperoni whole pizza warrior with serrated golden rim and cool goggles
   - BR `foods/food_08_lv3.png`：Sushi Lv3 — elite salmon-roe sushi ninja wearing dark face mask, red bandana, glowing dual blue katanas
9. **`sheet_09`（纯洋红底 `#FF00FF`）— Lv3 觉醒形态 C**
   - TL `foods/food_09_lv3.png`：Dumplings Lv3 — trio of golden-armored martial dumpling warriors in red headbands forming heroic squad
   - TR `foods/food_10_lv3.png`：Ramen Lv3 — deluxe dragon-patterned red ramen bowl master with glowing golden noodle whip and bamboo hat
   - BL `foods/food_11_lv3.png`：Cake Lv3 — grand two-tier royal strawberry cream cake princess with golden tiara and glowing star scepter
   - BR `foods/food_12_lv3.png`：Durian Lv3 — armored spiky durian cannon tank with dual wooden-iron wheels, aviator goggles, heavy brass barrel
10. **`sheet_10`（纯绿底 `#00FF00`）— Lv5 究极金色形态 A**
    - TL `foods/food_01_lv5.png`：Burger Lv5 — majestic triple-decker golden royal burger king with glowing crown, red-gold cape, molten-gold flaming gauntlets
    - TR `foods/food_02_lv5.png`：Fries Lv5 — royal golden-armored fries box king with golden laurel, cape, ornate golden 3-arrow crossbow
    - BL `foods/food_03_lv5.png`：MilkTea Lv5 — royal golden chalice boba goddess with golden crown lid, orbiting gold pearls, twin gilded heavy cannons
    - BR `foods/food_04_lv5.png`：Baozi Lv5 — radiant steamed bun grand archmage with ornate golden-purple wizard hat, cape, golden sun scepter, 3 glowing golden mini-buns
11. **`sheet_11`（纯绿底 `#00FF00`）— Lv5 究极金色形态 B**
    - TL `foods/food_05_lv5.png`：Chili Lv5 — molten-gold fire-god chili warrior in dragon armor wielding twin blazing dragon flamethrowers
    - TR `foods/food_06_lv5.png`：Ice Cream Lv5 — royal crystal snow-queen ice cream castle hero with glowing ice crown and frost wings
    - BL `foods/food_07_lv5.png`：Pizza Lv5 — supreme golden-crust molten-cheese solar pizza knight with blazing twin energy blades
    - BR `foods/food_08_lv5.png`：Sushi Lv5 — grand shogun sushi master wearing golden samurai kabuto helmet, crimson cape, twin glowing crimson-gold katanas
12. **`sheet_12`（纯洋红底 `#FF00FF`）— Lv5 究极金色形态 C**
    - TL `foods/food_09_lv5.png`：Dumplings Lv5 — legendary golden emperor dumpling king surrounded by glowing golden dumpling aura
    - TR `foods/food_10_lv5.png`：Ramen Lv5 — golden imperial dragon ramen bowl god with floating golden chopsticks and radiant broth halo
    - BL `foods/food_11_lv5.png`：Cake Lv5 — radiant royal wedding-cake empress with golden crown, glowing pink fairy wings, crystal wand
    - BR `foods/food_12_lv5.png`：Durian Lv5 — ultimate golden steampunk siege-engine durian fortress cannon with twin glowing golden barrels and crown
13. **`sheet_13`（纯洋红底 `#FF00FF`）— 第 4~5 章障碍、冰封格与小笼包小弟**
    - TL `props/prop_locker.png`：2.5D isometric comic yellow-and-indigo smart delivery locker booth obstacle
    - TR `props/prop_barrel.png`：2.5D isometric comic wooden Japanese izakaya sake barrel with rope tie
    - BL `props/slot_ice_lock.png`：2.5D isometric translucent frosted ice cube block wrapped with a cute golden padlock
    - BR `foods/minion_bun.png`：tiny adorable round smiling steamed mini-bun warrior charging forward with rosy cheeks
14. **`sheet_14`（纯绿底 `#00FF00`）— 底部夜宵图标 1~4**
    - TL `snacks/snack_burger.png`：cute glossy mini cartoon cheeseburger icon
    - TR `snacks/snack_onigiri.png`：cute glossy triangle rice ball onigiri wrapped in nori seaweed with cute smiling face
    - BL `snacks/snack_fries.png`：cute glossy mini red cup of golden crispy french fries icon
    - BR `snacks/snack_milktea.png`：cute glossy mini pearl milk tea cup with straw icon
15. **`sheet_15`（纯绿底 `#00FF00`）— 底部夜宵 5 + 核心 UI 道具**
    - TL `snacks/snack_baozi.png`：cute glossy mini white pleated steamed baozi bun on tiny bamboo leaf
    - TR `ui/greedy_cat.png`：clean chubby cream-orange greedy cat sticking out a huge pink drooling tongue wearing checkered scarf (no text)
    - BL `ui/chef_spatula.png`：2.5D glossy golden-trimmed steel chef spatula with orange wooden handle gleaming brightly
    - BR `ui/supply_box.png`：2.5D cute glowing treasure cardboard midnight-snack supply gift box tied with red ribbon
16. **`sheet_16`（纯洋红底 `#FF00FF`）— 宝箱、锅气与厨娘多表情**
    - TL `ui/star_chest.png`：2.5D ornate golden-trimmed wooden treasure chest with big golden star emblem
    - TR `ui/icon_wokhei.png`：2.5D blazing cartoon black iron wok pan bursting with bright orange-gold flames
    - BL `ui/chef_girl_happy.png`：cute chibi anime chef girl mascot with mint twin buns and white chef apron cheering happily with starry smile
    - BR `ui/chef_girl_shock.png`：same cute chibi mint-haired chef girl mascot looking comically surprised with wide eyes and hands on cheeks
17. **`sheet_17`（纯绿底 `#00FF00`）— 专属武器弹幕 1~4**
    - TL `vfx/proj_punch_wave.png`：bold red-and-gold crescent comic boxing punch shockwave energy arc
    - TR `vfx/proj_fry_arrow.png`：golden crispy french-fry arrow with sharp glowing tip and white fletching feathers pointing right
    - BL `vfx/proj_boba_pearl.png`：glossy dark brown sugar boba pearl glowing with amber caramel splash ring
    - BR `vfx/proj_pizza_disc.png`：top-down spinning golden pepperoni cheese pizza disc with motion blur streaks
18. **`sheet_18`（纯洋红底 `#FF00FF`）— 弹幕 5~6 + 增益底座**
    - TL `vfx/proj_sushi_slash.png`：crisp glowing white-and-crimson crossed twin katana crescent energy slash
    - TR `vfx/proj_durian_bomb.png`：round spiky neon-lime durian cannonball bomb with glowing fuse sparks
    - BL `props/slot_buff_atk.png`：2.5D isometric circular fiery red-and-gold glowing pedestal pad with flame emblem
    - BR `props/slot_buff_aspd.png`：2.5D isometric circular electric cyan-and-gold glowing pedestal pad with lightning emblem

### B. 6 张 9:16 竖屏高清场景背景（`750×1334` JPEG `<= 95 KB`）
19. `bg/ch1_fridge.jpg`：Top-down 2.5D cozy cartoon refrigerator interior game map backdrop, soft frosty sky-blue glass shelves, warm fridge night-light glow at top, cute cartoon milk/jam shelves along left & right borders, clean open center.
20. `bg/ch2_stove.jpg`：Top-down 2.5D warm comic kitchen stovetop tile game backdrop, creamy checkered ceramic tiles, warm orange stove glow, cast-iron trim along side edges, clean open center.
21. `bg/ch3_table.jpg`：Top-down 2.5D cozy late-night wooden dining table game backdrop, warm honey-oak wood planks, soft golden desk-lamp light pool from top-right, decorative coasters along outer edges, clean open center.
22. `bg/ch4_locker.jpg`：Top-down 2.5D night-time smart delivery locker alley game backdrop, deep indigo-purple starry night pavement tiles, glowing yellow and blue parcel locker doors at top, moonlit warm streetlamp ambiance, clean open center.
23. `bg/ch5_izakaya.jpg`：Top-down 2.5D warm Japanese late-night diner hardwood floor game backdrop, rich amber wood planks, swaying warm paper lanterns casting golden glow at top, wooden counter borders on sides, clean open center.
24. `bg/home_kitchen.jpg`：Vibrant 9:16 vertical commercial Q-comic mobile game home screen backdrop, warm lantern-lit late-night cozy gourmet kitchen interior with soft blurred shelves, warm golden radial sunburst center glow leaving clear center for hero characters.

---

## 四、给开发窗口的 `AssetManifest` 与 `build_release.js` 全量槽位预留规范

开发窗口可先在 `js/config.js` 的 `AssetManifest` 预留以下 **8 个图像分组**（`build_release.js` 同步扫描 `['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'audio']`），**无图时自动回退现有绘制，图一放进 `assets/` 零改代码即刻生效**：
- `foodEvolutions`：补齐 `food_01_lv3`~`food_12_lv3` 与 `food_01_lv5`~`food_12_lv5`（共 24 个槽位），渲染时按 `lv >= 5 -> _lv5`, `lv >= 3 -> _lv3`, 否则基础图自动降级读取。
- `props`：`prop_milk`, `prop_egg`, `prop_pot`, `prop_bowl`, `prop_locker`, `prop_barrel`, `slot_ice_lock`, `slot_buff_atk`, `slot_buff_aspd`。
- `snacks`：`snack_burger`, `snack_onigiri`, `snack_fries`, `snack_milktea`, `snack_baozi`。
- `vfx`：`proj_punch_wave`, `proj_fry_arrow`, `proj_boba_pearl`, `proj_pizza_disc`, `proj_sushi_slash`, `proj_durian_bomb`。
- `ui`：新增 `chef_girl_happy`, `chef_girl_shock`, `chef_spatula`, `supply_box`, `star_chest`, `icon_wokhei`（及 `greedy_cat`）。
- `bg`：新增 `home_kitchen: 'assets/bg/home_kitchen.jpg'`。
