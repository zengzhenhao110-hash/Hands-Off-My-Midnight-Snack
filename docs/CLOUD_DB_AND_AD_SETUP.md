# 《别动我的夜宵》本地缓存、云数据库与双端广告接入指南

## 1. 架构选型对比（按阶段零成本平滑演进）

| 阶段 | `CloudConfig.MODE` | 适用场景 | 运维成本 | 优缺点 |
| :--- | :--- | :--- | :--- | :--- |
| **首发极速版（默认）** | `'LOCAL_ONLY'` | 个人主体纯广告（IAA）首版过审上线 | **0 元/月**，无需域名与 ICP 备案 | 本地主备双槽缓存（`night_snack_save_v2` + `_bak` 容灾恢复），启动秒开；换手机不继承存档 |
| **微信云开发免运维版** | `'WX_CLOUD'` | 微信小程序/小游戏跨设备同步存档 | **0 元起**（微信原生云开发配额） | 天然获取 `_openid` 无需登录弹窗、无需购买服务器与备案域名 |
| **独立后端 / 抖音跨端版** | `'HTTP_API'` | 抖音/微信双端互通、排行榜、后续扩展全服数据 | 按需接 Supabase / Cloudflare D1 / 云服务器 | 统一 REST API，支持 PostgreSQL / MySQL 持久化与防作弊校验 |

> **建议**：个人开发者纯激励视频变现阶段，**不要**在首发前购买独立 ECS + 自建 MySQL + 备案域名。先用 `LOCAL_ONLY`（或微信云开发 `WX_CLOUD`）快速上线跑通留存与 eCPM，有稳定流水后再一键切换 `CloudConfig.MODE = 'HTTP_API'`，业务代码 **0 改动**。

---

## 2. 上线前 3 步配置清单

1. **填写真实激励视频广告位 ID**（[js/ad_ids.js](file:///d:/AI/biedongwoxiaoye/js/ad_ids.js)）：
   - 在微信公众平台 / 抖音开放平台后台创建 9 个激励视频广告位（`AD_01`~`AD_09`），替换占位符。
   - 真机已内建：按 `adUnitId` 单例复用 `createRewardedVideoAd`、静默预加载、广告期间自动暂停游戏 BGM 并在结束后恢复、以及每日最多 2 次网络兜底防刷上限。
2. **填写小游戏 AppID**：
   - 微信：[project.config.json](file:///d:/AI/biedongwoxiaoye/project.config.json) 中的 `appid`
   - 抖音：[project.tt.json](file:///d:/AI/biedongwoxiaoye/project.tt.json) 中的 `appid`
3. **（可选）开启云存档**：
   - **微信云开发**：在微信开发者工具开通云开发，将环境 ID 填入 [js/config.js](file:///d:/AI/biedongwoxiaoye/js/config.js) 的 `CloudConfig.WX_CLOUD_ENV`，并将 `MODE` 改为 `'WX_CLOUD'`，在云开发控制台新建集合 `player_saves`（权限设为：**仅创建者可读写**）。
   - **通用 HTTP API**：部署后端后将根地址填入 `CloudConfig.API_BASE_URL`，并将 `MODE` 改为 `'HTTP_API'`，配置好微信/抖音后台的 `request` 合法域名。

---

## 3. 通用后端数据库参考表结构（PostgreSQL / MySQL / Supabase 通用）

```sql
-- 1. 玩家核心云存档表（对应 CloudSync GET /saves/:saveId 与 POST /saves/sync）
CREATE TABLE IF NOT EXISTS player_saves (
  save_id        VARCHAR(64) PRIMARY KEY,
  platform       VARCHAR(16) NOT NULL,          -- 'WECHAT' | 'DOUYIN' | 'WEB_DEBUG'
  openid         VARCHAR(128) NULL,             -- 平台登录换取的 openid / unionid
  schema_version INT NOT NULL DEFAULT 3,
  unlocked_level INT NOT NULL DEFAULT 1,
  endless_best   INT NOT NULL DEFAULT 0,
  updated_at     BIGINT NOT NULL,               -- 客户端毫秒时间戳
  data_json      JSONB NOT NULL,                -- 完整 Storage.exportSnapshot() JSON（MySQL 用 JSON）
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_player_saves_openid ON player_saves(openid);

-- 2. 激励视频发奖流水表（用于对账与防刷分析）
CREATE TABLE IF NOT EXISTS ad_reward_logs (
  id             BIGSERIAL PRIMARY KEY,
  save_id        VARCHAR(64) NOT NULL,
  platform       VARCHAR(16) NOT NULL,
  slot_id        VARCHAR(16) NOT NULL,          -- 'AD_01' ~ 'AD_09'
  is_fallback    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ad_logs_save_day ON ad_reward_logs(save_id, created_at);

-- 3. 排行榜快照表
CREATE TABLE IF NOT EXISTS leaderboard_scores (
  save_id        VARCHAR(64) PRIMARY KEY,
  nickname       VARCHAR(64) NOT NULL DEFAULT '夜宵守护者',
  equipped_title VARCHAR(32) NOT NULL DEFAULT '',
  max_level      INT NOT NULL DEFAULT 1,
  endless_wave   INT NOT NULL DEFAULT 0,
  updated_at     BIGINT NOT NULL
);
```

### 微信云开发 `player_saves` 集合文档结构
- `_id`: 自动生成
- `_openid`: 微信云开发自动注入
- `schemaVersion`: `3`
- `saveId`: `"ns_xxx"`
- `platform`: `"WECHAT"`
- `updatedAt`: `1735448362000`
- `data`: 完整的 `Storage.exportSnapshot()` 对象
