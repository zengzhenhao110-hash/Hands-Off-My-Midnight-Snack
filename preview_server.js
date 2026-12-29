'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var BASE_PORT = Number(process.env.PORT) || 8088;
var ROOT = __dirname;
var ARGS = process.argv.slice(2);
var SHOULD_OPEN = ARGS.indexOf('--open') !== -1;
var OPEN_PAGE = '/index.html';
for (var ai = 0; ai < ARGS.length; ai++) {
  if (ARGS[ai].indexOf('--page=') === 0) {
    OPEN_PAGE = ARGS[ai].slice('--page='.length) || '/index.html';
    if (OPEN_PAGE.charAt(0) !== '/') OPEN_PAGE = '/' + OPEN_PAGE;
  }
}

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.woff2': 'font/woff2'
};

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      childProcess.spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      childProcess.spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      childProcess.spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch (e) {
    console.warn('[preview_server] Auto-open browser failed:', e && e.message);
  }
}

var server = http.createServer(function (req, res) {
  var reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';

  var safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  var fullPath = path.join(ROOT, safePath);
  if (fullPath.indexOf(ROOT) !== 0) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, function (statErr, stat) {
    if (statErr || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    var ext = path.extname(fullPath).toLowerCase();
    var contentType = MIME[ext] || 'application/octet-stream';
    var totalSize = stat.size;
    var rangeHeader = req.headers && req.headers.range;

    if (rangeHeader && /^bytes=/i.test(rangeHeader)) {
      var parts = rangeHeader.replace(/^bytes=/i, '').split('-');
      var start = parseInt(parts[0], 10);
      var end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;
      if (isNaN(start)) start = 0;
      if (isNaN(end) || end >= totalSize) end = totalSize - 1;
      if (start < 0 || start > end || start >= totalSize) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + totalSize });
        res.end();
        return;
      }
      var chunkSize = (end - start) + 1;
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + totalSize,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(fullPath, { start: start, end: end }).pipe(res);
      return;
    }

    fs.readFile(fullPath, function (err, data) {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': data.length,
        'Cache-Control': 'no-cache'
      });
      res.end(data);
    });
  });
});

function listenWithFallback(port, retriesLeft) {
  server.once('error', function (err) {
    if (err && err.code === 'EADDRINUSE' && retriesLeft > 0) {
      console.warn('[preview_server] Port ' + port + ' is in use, trying ' + (port + 1) + '...');
      listenWithFallback(port + 1, retriesLeft - 1);
    } else {
      console.error('[preview_server] Failed to start:', err);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', function () {
    var base = 'http://127.0.0.1:' + port;
    console.log('Preview server ready:');
    console.log('  - Game (index):   ' + base + '/index.html');
    console.log('  - Debug (preview):' + base + '/preview.html');
    console.log('  - Inline:         ' + base + '/preview_inline.html');
    if (SHOULD_OPEN) {
      openBrowser(base + OPEN_PAGE);
    }
  });
}

listenWithFallback(BASE_PORT, 10);
