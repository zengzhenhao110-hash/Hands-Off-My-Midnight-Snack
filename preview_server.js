'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');

var PORT = Number(process.env.PORT) || 8088;
var ROOT = __dirname;

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8'
};

var server = http.createServer(function (req, res) {
  var reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (reqPath === '/') reqPath = '/preview.html';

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
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', function () {
  console.log('Preview server running at http://127.0.0.1:' + PORT + '/preview.html');
});
