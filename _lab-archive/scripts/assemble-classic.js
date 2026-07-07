// One-shot: merge skin assets from archive with classic engine body
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const arch = fs.readFileSync(path.join(root, "archive/pixel-cat-v0.6.1-lab.js"), "utf8");
const body = fs.readFileSync(path.join(root, "scripts/classic-body.js"), "utf8");
const start = arch.indexOf("  var SKIN_BASE =");
const end = arch.indexOf("  function assign(");
if (start < 0 || end < 0) throw new Error("skin block not found");
const skinBlock = arch.slice(start, end);
const header = `/*!
 * PixelCat v1.0 — Classic (10Hz brain, 60Hz body)
 * Engine based on oneko.js (MIT, https://github.com/adryd325/oneko.js)
 * License: MIT
 */
(function (global, factory) {
  if (typeof module === "object" && typeof module.exports === "object") {
    module.exports = factory();
  } else {
    global.PixelCat = factory();
  }
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  var TICK = 0.1;
  var GRAVITY = 5;
  var JUMP_VY = -30;
  var VY_MAX = 34;
  var WALK_BASE = 12;
  var MOUSE_MIN_DIST = 110;
  var MOUSE_MIN_MOVE = 24;
  var GOAL_REACH = 48;
  var GIVEUP_MS = 4000;
  var CARET_PRIORITY_MS = 4000;
  var SCROLL_SETTLE_MS = 260;
  var BUCKET_SIZE = 256;

  var SPRITES = {
    idle: [[-3, -3]],
    alert: [[-7, -3]],
    scratchSelf: [[-5, 0], [-6, 0], [-7, 0]],
    scratchWallN: [[0, 0], [0, -1]],
    scratchWallS: [[-7, -1], [-6, -2]],
    scratchWallE: [[-2, -2], [-2, -3]],
    scratchWallW: [[-4, 0], [-4, -1]],
    tired: [[-3, -2]],
    sleeping: [[-2, 0], [-2, -1]],
    N: [[-1, -2], [-1, -3]],
    NE: [[0, -2], [0, -3]],
    E: [[-3, 0], [-3, -1]],
    SE: [[-5, -1], [-5, -2]],
    S: [[-6, -3], [-7, -2]],
    SW: [[-5, -3], [-6, -1]],
    W: [[-4, -2], [-4, -3]],
    NW: [[-1, 0], [-1, -1]]
  };

`;
const footer = "\n});\n";
fs.writeFileSync(path.join(root, "pixel-cat.js"), header + skinBlock + body + footer);
console.log("wrote pixel-cat.js", fs.statSync(path.join(root, "pixel-cat.js")).size);
