'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');

var BASE_PORT = Number(process.env.PORT) || 8088;
var ROOT = __dirname;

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
  '.css': 'text/css; charset=utf-8'
};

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

  fs.readFile(fullPath, function (err, data) {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    var ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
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
    console.log('Preview server running at http://127.0.0.1:' + port + '/index.html (or /preview.html for debug bar)');
  });
}

listenWithFallback(BASE_PORT, 5);
