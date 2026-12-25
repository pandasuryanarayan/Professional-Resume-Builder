#!/usr/bin/env node
'use strict';

/**
 * Stamps a new build id into index.html and version.json.
 *
 * Run this before every deploy:
 *   node scripts/bump-build.js
 *   git commit -am "deploy: <build>"
 *   git push
 *
 * It keeps three things in agreement:
 *   - <meta name="build" content="..."> in index.html
 *   - the ?v=... query on every css/ and js/ asset URL
 *   - version.json, which the page fetches at runtime to spot a newer build
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, 'index.html');
const VERSION = path.join(ROOT, 'version.json');

function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return [
        d.getUTCFullYear(), p(d.getUTCMonth() + 1), p(d.getUTCDate()),
        '-',
        p(d.getUTCHours()), p(d.getUTCMinutes()),
    ].join('');
}

const build = process.argv[2] || stamp();
let html = fs.readFileSync(HTML, 'utf8');

if (!/<meta name="build" content="[^"]*">/.test(html)) {
    console.error('index.html has no <meta name="build"> tag - nothing to stamp.');
    process.exit(1);
}

html = html.replace(/(<meta name="build" content=")[^"]*(")/, `$1${build}$2`);

let assets = 0;
html = html.replace(/(src|href)="((?:css|js)\/[^"?]+)(?:\?v=[^"]*)?"/g, (_m, attr, url) => {
    assets += 1;
    return `${attr}="${url}?v=${build}"`;
});

fs.writeFileSync(HTML, html);
fs.writeFileSync(VERSION, JSON.stringify({ build }, null, 2) + '\n');

console.log(`build ${build}`);
console.log(`  index.html   meta tag + ${assets} asset urls`);
console.log('  version.json');
