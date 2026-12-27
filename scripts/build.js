#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_FILE = path.join(DIST_DIR, 'babuino-creed.html');

const CSS_FILE = 'styles.css';
const JS_FILES = [
  'config.js',
  'i18n.js',
  'levels.js',
  'baboon.js',
  'world_art.js',
  'vfx.js',
  'audio.js',
  'engine.js',
  'hud.js',
  'main.js'
];

const FAVICON_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%230b1117'/%3E%3Cpath d='M32 6L56 54H45L32 25L19 54H8L32 6Z' fill='%23e6b85c'/%3E%3Cpath d='M32 22L42 46H22L32 22Z' fill='%23c92a2a'/%3E%3Ccircle cx='32' cy='46' r='4' fill='%234be3ff'/%3E%3C/svg%3E";

function readSource(relName) {
  const fullPath = path.join(SRC_DIR, relName);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required source file: ${fullPath}`);
  }
  return fs.readFileSync(fullPath, 'utf8');
}

function escapeInlineStyle(css) {
  return css.replace(/<\/style/gi, '<\\/style');
}

function escapeInlineScript(js) {
  return js.replace(/<\/script/gi, '<\\/script');
}

function checkNoExternalUrls(content, label) {
  // Allow XML/SVG namespace URIs (http://www.w3.org/...)
  const matches = content.match(/https?:\/\/[^\s"'`)>]+/gi) || [];
  const disallowed = matches.filter(
    (u) => !u.startsWith('http://www.w3.org/') && !u.startsWith('https://www.w3.org/')
  );
  if (disallowed.length > 0) {
    throw new Error(`External network URL found in ${label}: ${disallowed.join(', ')}`);
  }
}

function build() {
  const cssRaw = readSource(CSS_FILE);
  checkNoExternalUrls(cssRaw, `src/${CSS_FILE}`);

  const jsBlocks = JS_FILES.map((file) => {
    const code = readSource(file);
    checkNoExternalUrls(code, `src/${file}`);
    return `/* === MODULE: src/${file} === */\n${escapeInlineScript(code)}\n`;
  });

  const html = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />',
    '  <meta name="theme-color" content="#090d11" />',
    '  <title>Creed of the Canopy: Babuino</title>',
    `  <link rel="icon" type="image/svg+xml" href="${FAVICON_URI}" />`,
    '  <style>html,body,#game-shell,#game-canvas{margin:0;padding:0;width:100%;height:100%;background:#090d11;color:#f4efe6;overflow:hidden;}</style>',
    '  <style>',
    escapeInlineStyle(cssRaw),
    '  </style>',
    '</head>',
    '<body>',
    '  <div id="game-shell">',
    '    <canvas id="game-canvas" aria-label="Creed of the Canopy: Babuino"></canvas>',
    '    <div id="hud-root"></div>',
    '  </div>',
    '  <script>',
    jsBlocks.join('\n'),
    '  </script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');

  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, html, 'utf8');

  const bytes = Buffer.byteLength(html, 'utf8');
  const kb = (bytes / 1024).toFixed(1);
  console.log(`Built ${OUT_FILE} (${bytes} bytes / ${kb} KB) from styles.css + ${JS_FILES.length} JS modules.`);
}

try {
  build();
} catch (err) {
  console.error('BUILD FAILED:', err.message);
  process.exit(1);
}
