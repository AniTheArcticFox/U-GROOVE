#!/usr/bin/env node
/*
 * build-defaults.js  -  generates Defaults/defaults.json for U-Groove
 *
 * GitHub Pages can't list a folder, so the app needs a manifest of the demo songs
 * plus the tags/settings that should ship with them. This script builds it.
 *
 * Usage (run from the repo root, next to index.html):
 *
 *   node build-defaults.js                      # uses Defaults/u-groove-config.json, else ./u-groove-config.json
 *   node build-defaults.js path/to/config.json  # use a specific config as the source of tags/settings
 *
 * Typical workflow:
 *   1. Put the demo audio files in ./Defaults
 *   2. Tag/edit them in U-Groove. Either open your normal library (your big config already has
 *      them), or pick the Defaults folder itself as the music folder (U-Groove then saves a small
 *      Defaults/u-groove-config.json).
 *   3. Run this script, commit Defaults/ and push.
 *
 * Only songs that are actually in ./Defaults are copied out of the source config, so the rest of
 * your library (and your personal app settings) is never published.
 */
const fs = require('fs');
const path = require('path');

const DEFAULTS_DIR = path.join(process.cwd(), 'Defaults');
const OUT_FILE = path.join(DEFAULTS_DIR, 'defaults.json');
const AUDIO_EXT = /\.(mp3|m4a|wav|flac|ogg|opus|aac)$/i;
// Personal/runtime values that shouldn't be shipped
const STRIP_SONG_KEYS = ['lastPlayed'];

function fail(msg) { console.error('\n✗ ' + msg + '\n'); process.exit(1); }

if (!fs.existsSync(DEFAULTS_DIR)) fail(`No "Defaults" folder found in ${process.cwd()}. Run this from the repo root.`);

// ---- find the config to read tags/settings from
const candidates = [process.argv[2], path.join(DEFAULTS_DIR, 'u-groove-config.json'), path.join(process.cwd(), 'u-groove-config.json')].filter(Boolean);
const configPath = candidates.find(p => fs.existsSync(p));
if (!configPath) fail('Could not find a u-groove-config.json. Pass its path as an argument.');
console.log('Reading tags/settings from:', path.relative(process.cwd(), configPath));

let source;
try { source = JSON.parse(fs.readFileSync(configPath, 'utf8')); }
catch (e) { fail('Could not parse ' + configPath + ': ' + e.message); }
const sourceSongs = source.songs || source; // old flat format support

// ---- audio files
const files = fs.readdirSync(DEFAULTS_DIR, { withFileTypes: true })
  .filter(d => d.isFile() && AUDIO_EXT.test(d.name))
  .map(d => d.name)
  .sort((a, b) => a.localeCompare(b));
if (files.length === 0) fail('No audio files found in the Defaults folder.');

// ---- songs
const songs = {};
const usedTags = new Set();
let totalBytes = 0;
files.forEach(name => {
  totalBytes += fs.statSync(path.join(DEFAULTS_DIR, name)).size;
  const entry = sourceSongs[name];
  if (!entry) { console.warn(`  ! "${name}" has no entry in the config (it will ship with no tags)`); return; }
  const copy = JSON.parse(JSON.stringify(entry));
  STRIP_SONG_KEYS.forEach(k => delete copy[k]);
  if (!copy.metadataScanned) console.warn(`  ! "${name}" has no scanned metadata yet - open it once in U-Groove first`);
  songs[name] = copy;
  (copy.tags || []).forEach(t => usedTags.add(t));
});

// ---- tag definitions (category/color/weight) only for tags these songs use
const masterTags = {};
usedTags.forEach(tag => {
  const info = (source.masterTags || {})[tag];
  if (info) {
    const { songCount, ...rest } = info; // counts are recalculated by the app
    masterTags[tag] = rest;
  }
});
const tagAliases = {};
Object.entries(source.tagAliases || {}).forEach(([alias, target]) => { if (usedTags.has(target)) tagAliases[alias] = target; });

// ---- durations
const songDurations = {};
files.forEach(name => { if (source.songDurations && source.songDurations[name] != null) songDurations[name] = source.songDurations[name]; });

const out = { version: 1, generated: new Date().toISOString(), files, songs, masterTags, tagAliases, songDurations };
fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2));

console.log(`\n✓ Wrote ${path.relative(process.cwd(), OUT_FILE)}`);
console.log(`  ${files.length} songs, ${usedTags.size} tags, ${(totalBytes / 1048576).toFixed(1)} MB of audio`);
if (totalBytes > 60 * 1048576) console.warn('  ! Visitors download every demo song when they click "Try Demo Songs" - consider keeping this under ~60 MB.');
if (fs.existsSync(path.join(DEFAULTS_DIR, 'u-groove-config.json'))) console.log('  Tip: add "Defaults/u-groove-config.json" to .gitignore - it is only a working file.');
