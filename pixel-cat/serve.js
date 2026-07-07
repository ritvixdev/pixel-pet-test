// Tiny static server for testing the PixelCat demo locally.
// Usage: node serve.js  → http://localhost:8137/demo.html
var http = require("http");
var fs = require("fs");
var path = require("path");
var root = __dirname;
var types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".gif": "image/gif",
  ".json": "application/json",
  ".md": "text/plain"
};
http
  .createServer(function (req, res) {
    var urlPath = decodeURIComponent(req.url.split("?")[0]);
    if (urlPath === "/") urlPath = "/demo.html";
    var file = path.normalize(path.join(root, urlPath));
    if (file.indexOf(root) !== 0) {
      res.writeHead(403);
      return res.end("forbidden");
    }
    fs.readFile(file, function (err, data) {
      if (err) {
        res.writeHead(404);
        return res.end("not found: " + urlPath);
      }
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  })
  .listen(8137, "127.0.0.1", function () {
    console.log("PixelCat demo at http://localhost:8137/demo.html");
  });
