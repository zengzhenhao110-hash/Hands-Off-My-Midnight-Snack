(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.CloudSync = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var _status = {
    mode: 'LOCAL_ONLY',
    state: 'idle',
    lastSyncTs: 0,
    lastPullTs: 0,
    error: null
  };
  var _timer = null;
  var _dirty = false;
  var _inFlight = false;
  var _wxDb = null;
  var _docId = null;

  function getCloudConfig() {
    return (NS.Config && NS.Config.CloudConfig) || { MODE: 'LOCAL_ONLY' };
  }

  function getMode() {
    return getCloudConfig().MODE || 'LOCAL_ONLY';
  }

  function getStatus() {
    return {
      mode: getMode(),
      state: _status.state,
      lastSyncTs: _status.lastSyncTs,
      lastPullTs: _status.lastPullTs,
      dirty: _dirty,
      error: _status.error
    };
  }

  function requestJson(method, url, body, onSuccess, onFail) {
    var cfg = getCloudConfig();
    var timeoutMs = cfg.REQUEST_TIMEOUT_MS || 6000;
    var api = NS.Platform && NS.Platform.getMiniGameApi ? NS.Platform.getMiniGameApi() : null;

    if (api && typeof api.request === 'function') {
      try {
        api.request({
          url: url,
          method: method,
          timeout: timeoutMs,
          header: { 'content-type': 'application/json' },
          data: body || undefined,
          success: function (res) {
            if (res && res.statusCode >= 200 && res.statusCode < 300) {
              if (onSuccess) onSuccess(res.data || {});
            } else {
              if (onFail) onFail('HTTP_' + (res ? res.statusCode : 0));
            }
          },
          fail: function (err) {
            if (onFail) onFail((err && err.errMsg) || 'REQUEST_FAIL');
          }
        });
      } catch (e) {
        if (onFail) onFail(e.message || 'REQUEST_ERR');
      }
      return;
    }

    if (typeof root.fetch === 'function') {
      try {
        var opts = {
          method: method,
          headers: { 'Content-Type': 'application/json' }
        };
        if (body && method !== 'GET') opts.body = JSON.stringify(body);
        root.fetch(url, opts).then(function (r) {
          if (!r || !r.ok) throw new Error('HTTP_' + (r ? r.status : 0));
          return r.json();
        }).then(function (json) {
          if (onSuccess) onSuccess(json || {});
        }).catch(function (err) {
          if (onFail) onFail((err && err.message) || 'FETCH_FAIL');
        });
      } catch (e2) {
        if (onFail) onFail(e2.message || 'FETCH_ERR');
      }
      return;
    }

    if (onFail) onFail('NO_HTTP_CLIENT');
  }

  function pullAndMerge(onDone) {
    var mode = getMode();
    var cfg = getCloudConfig();
    if (mode === 'LOCAL_ONLY') {
      _status.state = 'local';
      if (onDone) onDone({ ok: true, mode: mode });
      return;
    }

    if (mode === 'WX_CLOUD') {
      if (!_wxDb) {
        _status.state = 'offline';
        if (onDone) onDone({ ok: false, reason: 'NO_WX_DB' });
        return;
      }
      try {
        var colName = cfg.WX_COLLECTION || 'player_saves';
        _wxDb.collection(colName).limit(1).get().then(function (res) {
          var docs = (res && res.data) || [];
          _status.lastPullTs = Date.now();
          if (docs.length > 0) {
            _docId = docs[0]._id || null;
            if (docs[0].data && NS.Storage && NS.Storage.mergeRemoteSave) {
              NS.Storage.mergeRemoteSave(docs[0].data);
            }
          }
          _status.state = 'synced';
          _status.error = null;
          if (onDone) onDone({ ok: true, mode: mode, merged: docs.length > 0 });
        }).catch(function (err) {
          _status.state = 'offline';
          _status.error = (err && err.errMsg) || 'WX_PULL_FAIL';
          if (onDone) onDone({ ok: false, error: _status.error });
        });
      } catch (e) {
        _status.state = 'offline';
        _status.error = e.message;
        if (onDone) onDone({ ok: false, error: _status.error });
      }
      return;
    }

    if (mode === 'HTTP_API') {
      var base = (cfg.API_BASE_URL || '').replace(/\/+$/, '');
      if (!base || !NS.Storage) {
        _status.state = 'offline';
        if (onDone) onDone({ ok: false, reason: 'NO_API_BASE' });
        return;
      }
      var saveId = NS.Storage.get().saveId;
      requestJson('GET', base + '/saves/' + encodeURIComponent(saveId), null, function (res) {
        _status.lastPullTs = Date.now();
        var remoteData = res && (res.data || (res.save && res.save.data));
        if (remoteData && NS.Storage.mergeRemoteSave) {
          NS.Storage.mergeRemoteSave(remoteData);
        }
        _status.state = 'synced';
        _status.error = null;
        if (onDone) onDone({ ok: true, mode: mode, merged: Boolean(remoteData) });
      }, function (err) {
        _status.state = 'offline';
        _status.error = err;
        if (onDone) onDone({ ok: false, error: err });
      });
    }
  }

  function init(onDone) {
    var mode = getMode();
    var cfg = getCloudConfig();
    _status.mode = mode;

    if (mode === 'LOCAL_ONLY') {
      _status.state = 'local';
      if (onDone) onDone({ ok: true, mode: mode });
      return;
    }

    if (mode === 'WX_CLOUD') {
      var wxApi = root.wx;
      if (wxApi && wxApi.cloud && typeof wxApi.cloud.init === 'function' && cfg.WX_CLOUD_ENV) {
        try {
          wxApi.cloud.init({ env: cfg.WX_CLOUD_ENV, traceUser: true });
          _wxDb = wxApi.cloud.database();
          pullAndMerge(onDone);
          return;
        } catch (e) {
          _status.state = 'offline';
          _status.error = e.message;
        }
      } else {
        _status.state = 'offline';
        _status.error = 'WX_CLOUD_UNAVAILABLE';
      }
      if (onDone) onDone({ ok: false, mode: mode, error: _status.error });
      return;
    }

    if (mode === 'HTTP_API') {
      pullAndMerge(onDone);
    }
  }

  function scheduleUpload(reason) {
    _dirty = true;
    if (getMode() === 'LOCAL_ONLY') return;
    if (_timer && typeof clearTimeout === 'function') {
      clearTimeout(_timer);
      _timer = null;
    }
    if (typeof setTimeout === 'function') {
      var delay = getCloudConfig().SYNC_DEBOUNCE_MS || 15000;
      _timer = setTimeout(function () {
        _timer = null;
        flushNow(reason || 'debounce');
      }, delay);
    }
  }

  function flushNow(reason, onDone) {
    if (_timer && typeof clearTimeout === 'function') {
      clearTimeout(_timer);
      _timer = null;
    }
    var mode = getMode();
    if (mode === 'LOCAL_ONLY') {
      if (onDone) onDone({ ok: true, mode: mode, skipped: true });
      return;
    }
    if (_inFlight || (!_dirty && !reason)) {
      if (onDone) onDone({ ok: true, skipped: true });
      return;
    }
    if (!NS.Storage) return;

    var snap = NS.Storage.exportSnapshot();
    var cfg = getCloudConfig();
    var payload = {
      schemaVersion: snap.schemaVersion || NS.Storage.SCHEMA_VERSION || 3,
      saveId: snap.saveId,
      platform: NS.Platform ? NS.Platform.env : 'WEB_DEBUG',
      reason: reason || 'manual',
      updatedAt: snap.updatedAt || Date.now(),
      data: snap
    };

    _inFlight = true;
    _status.state = 'syncing';

    function finishOk() {
      _inFlight = false;
      _dirty = false;
      _status.lastSyncTs = Date.now();
      _status.state = 'synced';
      _status.error = null;
      if (onDone) onDone({ ok: true, mode: mode });
    }

    function finishErr(err) {
      _inFlight = false;
      _status.state = 'offline';
      _status.error = err;
      if (onDone) onDone({ ok: false, error: err });
    }

    if (mode === 'WX_CLOUD') {
      if (!_wxDb) { finishErr('NO_WX_DB'); return; }
      try {
        var col = _wxDb.collection(cfg.WX_COLLECTION || 'player_saves');
        var p = _docId ? col.doc(_docId).update({ data: payload }) : col.add({ data: payload });
        p.then(function (res) {
          if (!_docId && res && res._id) _docId = res._id;
          finishOk();
        }).catch(function (err) {
          finishErr((err && err.errMsg) || 'WX_SYNC_FAIL');
        });
      } catch (e) {
        finishErr(e.message);
      }
      return;
    }

    if (mode === 'HTTP_API') {
      var base = (cfg.API_BASE_URL || '').replace(/\/+$/, '');
      if (!base) { finishErr('NO_API_BASE'); return; }
      requestJson('POST', base + '/saves/sync', payload, finishOk, finishErr);
    }
  }

  return {
    init: init,
    pullAndMerge: pullAndMerge,
    scheduleUpload: scheduleUpload,
    flushNow: flushNow,
    getStatus: getStatus,
    getMode: getMode
  };
});
