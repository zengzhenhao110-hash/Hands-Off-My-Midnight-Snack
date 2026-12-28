# Hands Off My Midnight Snack (《别动我的夜宵》)

> **[Play Online / 在线直接试玩](https://zengzhenhao110-hash.github.io/Hands-Off-My-Midnight-Snack/)** | **[Debug Mode / 调试版试玩（支持切章/跳关/加金币）](https://zengzhenhao110-hash.github.io/Hands-Off-My-Midnight-Snack/preview.html)**

A lightweight, 100% original 9:16 vertical food-defense & merge mini-game built with **native JavaScript + HTML5 Canvas 2D + Web Audio API** (zero heavy engine dependencies, `< 4 MB` first package), targeting **WeChat Mini-Game (`wx`)**, **Douyin Mini-Game (`tt`)**, and **Web browser** preview.

## Features
- **4x3 Integrated Kitchen Battlefield**: Seamless 2.5D chapter backgrounds across 5 chapters (50 campaign levels) + Endless Night Mode + Daily Menu Challenge.
- **Summon, Merge & Synergies**: Gold summon with 4th-summon pity, one-tap & drag-to-merge (up to Lv.5), adjacent meal synergies, and WokHei frenzy mode.
- **Roguelike & Rampage Skills**: Per-wave 3-pick upgrades, Chef Spatula pushback & stun, mini-bun summons, flame pillars, boba lasers, and spinning pizza discs.
- **Zero-404 External Asset Support**: Drop PNG/JPG artwork into `assets/bg/`, `assets/foods/`, and `assets/enemies/` and rebuild; missing entries automatically fall back to procedural Q-version Canvas 2D vector art.

## Local Preview
- Open `preview_inline.html` directly in a browser (single-file zero-dependency build).
- Or open `preview.html` / run `start_preview.bat` (`node preview_server.js`).

## Build & Verify
```bash
# Sync assets & build single-file inline preview
node build_inline_preview.js

# Build clean WeChat & Douyin release packages into dist/
node build_release.js

# Run verification suites
node tests/verify_stage1.js
node tests/verify_stage2.js
node tests/verify_stage3.js
node tests/verify_release.js
```
