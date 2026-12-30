(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.AdIds = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  /**
   * 集中式激励视频广告位 ID 配置表
   * 上架前请在微信公众平台 / 抖音开放平台申请真实 adUnitId 后替换对应占位符，
   * 替换完成后运行 `node build_release.js` 重新生成 dist/wechat 与 dist/douyin。
   */
  return {
    wechat: {
      AD_01: 'adunit-wx-revive-placeholder',   // 请大厨复活（恢复3份夜宵+全屏清怪+10秒狂暴）
      AD_02: 'adunit-wx-double-placeholder',   // 通关结算双倍奖励
      AD_03: 'adunit-wx-refresh-placeholder',  // 肉鸽三选一刷新
      AD_04: 'adunit-wx-takeall-placeholder',  // 传说三选一全员都要
      AD_05: 'adunit-wx-durian-placeholder',   // 试用限定「榴莲大炮」
      AD_06: 'adunit-wx-offline-placeholder',  // 离线挂机收益翻倍
      AD_07: 'adunit-wx-supply-placeholder',   // 主页免费补给箱
      AD_08: 'adunit-wx-daily-placeholder',    // 每日菜单挑战额外重试
      AD_09: 'adunit-wx-lv5boost-placeholder', // 缺1合5星免费补位
      AD_10: 'adunit-wx-skin-placeholder',     // 皮肤衣橱广告解锁
      AD_11: 'adunit-wx-gacha-placeholder'     // 深夜美食扭蛋机免费扭蛋
    },
    douyin: {
      AD_01: 'adunit-tt-revive-placeholder',   // 请大厨复活
      AD_02: 'adunit-tt-double-placeholder',   // 通关结算双倍奖励
      AD_03: 'adunit-tt-refresh-placeholder',  // 肉鸽三选一刷新
      AD_04: 'adunit-tt-takeall-placeholder',  // 传说三选一全员都要
      AD_05: 'adunit-tt-durian-placeholder',   // 试用限定「榴莲大炮」
      AD_06: 'adunit-tt-offline-placeholder',  // 离线挂机收益翻倍
      AD_07: 'adunit-tt-supply-placeholder',   // 主页免费补给箱
      AD_08: 'adunit-tt-daily-placeholder',    // 每日菜单挑战额外重试
      AD_09: 'adunit-tt-lv5boost-placeholder', // 缺1合5星免费补位
      AD_10: 'adunit-tt-skin-placeholder',     // 皮肤衣橱广告解锁
      AD_11: 'adunit-tt-gacha-placeholder'     // 深夜美食扭蛋机免费扭蛋
    }
  };
});
