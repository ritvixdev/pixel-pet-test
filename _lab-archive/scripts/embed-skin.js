#!/usr/bin/env node
"use strict";

var fs = require("fs");
var path = require("path");
var https = require("https");

var ROOT = path.join(__dirname, "..");
var GIF = path.join(ROOT, "assets", "oneko-maia.gif");
var ENGINE = path.join(ROOT, "pixel-cat.js");
var MARKER_START = "/*__SKINS_EMBEDDED_START__*/";
var MARKER_END = "/*__SKINS_EMBEDDED_END__*/";

function download(url, dest) {
  return new Promise(function (resolve, reject) {
    var file = fs.createWriteStream(dest);
    https
      .get(url, function (res) {
        if (res.statusCode === 301 || res.statusCode === 302) {
          file.close();
          return download(res.headers.location, dest).then(resolve, reject);
        }
        res.pipe(file);
        file.on("finish", function () {
          file.close(resolve);
        });
      })
      .on("error", reject);
  });
}

function ensureGif() {
  if (fs.existsSync(GIF)) return Promise.resolve();
  fs.mkdirSync(path.dirname(GIF), { recursive: true });
  return download(
    "https://raw.githubusercontent.com/kyrie25/spicetify-oneko/main/assets/oneko/oneko-maia.gif",
    GIF
  );
}

function embedBlock(b64) {
  return (
    MARKER_START +
    '\n  var SKINS_EMBEDDED = { maia: "data:image/gif;base64,' +
    b64 +
    '" };\n  ' +
    MARKER_END
  );
}

function patchEngine(b64) {
  var src = fs.readFileSync(ENGINE, "utf8");
  var block = embedBlock(b64);
  var re = new RegExp(
    MARKER_START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      "[\\s\\S]*?" +
      MARKER_END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  if (!re.test(src)) {
    console.error("Markers not found in pixel-cat.js — add SKINS_EMBEDDED placeholders first.");
    process.exit(1);
  }
  src = src.replace(re, block);
  fs.writeFileSync(ENGINE, src);
  console.log("Embedded maia skin (" + Math.round(b64.length * 0.75) + " bytes) into pixel-cat.js");
}

ensureGif()
  .then(function () {
    var b64 = fs.readFileSync(GIF).toString("base64");
    patchEngine(b64);
  })
  .catch(function (err) {
    console.error(err);
    process.exit(1);
  });
