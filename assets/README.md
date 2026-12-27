# 外置美术资源替换指南（Stage 2 全量清单）

当前版本已内置 **3D 糖果控件 + 5 章分层背景 + 12 美食/12 敌人/5 首领 Q 版矢量绘制 + 专属子弹粒子**，无需任何外部图片即可零报错运行。
后续放入 PNG / JPG 资源后，打开 `js/config.js` 将 `MonetizationConfig.ENABLE_EXTERNAL_ASSETS` 设为 `true` 即可无缝替换（单图缺失时自动回退矢量图）。

## 1. 章节背景图（`assets/bg/`，规格 `750 × 1334` JPG/PNG）
- `ch1_fridge.jpg`：第 1 章冰箱保卫战
- `ch2_stove.jpg`：第 2 章灶台攻防战
- `ch3_table.jpg`：第 3 章餐桌守卫战
- `ch4_locker.jpg`：第 4 章外卖柜夜战
- `ch5_izakaya.jpg`：第 5 章深夜食堂

## 2. 12 个美食立绘（`assets/foods/`，规格 `160 × 160` 透明底 PNG）
- `food_01.png` 汉堡队长
- `food_02.png` 薯条射手
- `food_03.png` 奶茶法师
- `food_04.png` 包子肉盾
- `food_05.png` 辣椒酱
- `food_06.png` 冰淇淋
- `food_07.png` 披萨飞盘
- `food_08.png` 寿司忍者
- `food_09.png` 饺子兄弟
- `food_10.png` 拉面师傅
- `food_11.png` 蛋糕公主
- `food_12.png` 榴莲大炮

## 3. 12 种敌人 + 5 首领（`assets/enemies/`，普通 `160 × 160` / 首领 `240 × 240` 透明底 PNG）
- 敌人：`rat.png`、`ant.png`、`elite_rat.png`、`cockroach.png`、`fly.png`、`cat.png`、`snail.png`、`spider.png`、`mosquito.png`、`beetle.png`、`bat.png`、`hedgehog.png`、`crow.png`
- 首领：`boss_rat.png`、`boss_cockroach.png`、`boss_cat.png`、`boss_fly.png`、`boss_raccoon.png`
