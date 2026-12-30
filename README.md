# Hands Off My Midnight Snack (《别动我的夜宵》)

> **[Play Online / 在线直接试玩](https://zengzhenhao110-hash.github.io/Hands-Off-My-Midnight-Snack/)** | **[Debug Mode / 调试版试玩（支持切章/跳关/加金币）](https://zengzhenhao110-hash.github.io/Hands-Off-My-Midnight-Snack/preview.html)** | **[开发交接与架构总览 (PROJECT_DEV_HANDOFF.md)](./PROJECT_DEV_HANDOFF.md)**

A lightweight, 100% original 9:16 vertical (`750×1334`) food-defense & merge mini-game (`v1.4.0`) built with **native JavaScript (UMD) + HTML5 Canvas 2D + Web Audio API / MP3** (zero heavy engine dependencies, `2.25 MB` first package via triple subpackages), targeting **WeChat Mini-Game (`wx`)**, **Douyin Mini-Game (`tt`)**, and **Web browser** preview.

## Features (v1.4.0)
- **8 Chapters, 80 Levels, 40 Dynamic Scenes**: Seamless 6-pass curved roads with per-2-level visual & weather rotation (`snow`, `rain`, `storm`, `sparks`, `steam`, `sakura`, `gold`, `neon`), plus Endless Night Mode & Daily Menu Challenge.
- **18 Foods × 5 Evolutions × 4 Culinary Roles & 8 Synergies**: Gold summon with 4th-summon pity, one-tap & drag-to-merge (`+20` gold bonus on manual merge), breakable bounty eggs, Chef Spatula pushback/stun, WokHei frenzy, and `tutorialV14` 5-step interactive onboarding.
- **32 Enemies, Full-Roster 5 Skins, 3D Model Viewer & Gacha**: Collector & multi-accessory skins, interactive 2.5D/3D turntable showcase, Midnight Gacha Machine (`AD_11` + 5-pull hard pity), Chef Name Plaque + 10 non-repeating victory praise ceremonies.
- **388 HD Images & 100 Stereo MP3 Tracks**: Zero-404 external asset manifest, 20-track Jukebox with `🔥 Hype / 🎉 Fun / 🌙 Chill` tabs & 1-tap quick next, and 6 switchable home themes.

## Local Preview
- Open `preview_inline.html` directly in a browser (single-file zero-dependency build).
- Or run `start_preview.bat` (`node preview_server.js`) and visit `http://127.0.0.1:8088/preview.html` or `http://127.0.0.1:8088/index.html`.

## Build & Verify
```bash
# 1. Sync assets & build single-file inline preview
node build_inline_preview.js

# 2. Build clean WeChat & Douyin release packages into dist/
node build_release.js

# 3. Run all 22 automated verification suites
node tests/verify_release.js
node tests/verify_v14_perfection_10of10.js
```
