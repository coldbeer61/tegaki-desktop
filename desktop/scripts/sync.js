// Builds tegaki.js (same steps as `rake concat` in the Rakefile, no Ruby needed)
// and copies it plus the CSS into renderer/.
const fs = require('fs');
const path = require('path');

// Find the tegaki source folder (the one containing js/main.js and css/tegaki.css).
// Order: TEGAKI_SRC env var, the parent folder, then any tegaki* folder next to desktop/.
function findRoot() {
  const desktopDir = path.join(__dirname, '..');
  const parent = path.join(desktopDir, '..');
  const candidates = [];
  if (process.env.TEGAKI_SRC) candidates.push(path.resolve(process.env.TEGAKI_SRC));
  candidates.push(parent);
  try {
    for (const name of fs.readdirSync(parent)) {
      if (!/^tegaki/i.test(name)) continue;
      const dir = path.join(parent, name);
      candidates.push(dir);
      try { // zips often unpack as tegaki-x.y.z/tegaki-x.y.z
        for (const sub of fs.readdirSync(dir)) candidates.push(path.join(dir, sub));
      } catch (e) {}
    }
  } catch (e) {}
  return candidates.find((d) =>
    fs.existsSync(path.join(d, 'js', 'main.js')) && fs.existsSync(path.join(d, 'css', 'tegaki.css')));
}

const root = findRoot();
if (!root) {
  console.error('Could not find the tegaki source folder (the one with js/ and css/).\n' +
    'Either move this desktop/ folder inside it, or set TEGAKI_SRC to its path, e.g.\n' +
    '  PowerShell:  $env:TEGAKI_SRC="C:\\path\\to\\tegaki-0.9.4"; npm start');
  process.exit(1);
}
console.log('Using tegaki source at ' + root);
const jsDir = path.join(root, 'js');
const out = path.join(__dirname, '..', 'renderer');

const lang = /^[a-z]+$/.test(process.env.TEGAKI_LANG || '') ? process.env.TEGAKI_LANG : 'en';
const noReplay = process.env.TEGAKI_NO_REPLAY === '1';

const parts = [
  Buffer.from("/*! tegaki.js, MIT License */'use strict';"),
  fs.readFileSync(path.join(jsDir, 'strings', lang + '.js'))
];

['tool', 'brush', 'pencil', 'airbrush', 'pen', 'bucket', 'tone', 'pipette', 'blur', 'eraser']
  .forEach((t) => parts.push(fs.readFileSync(path.join(jsDir, 'tools', t + '.js'))));

const replaySrc = ['replayrecorder.js', 'replayviewer.js'];
fs.readdirSync(jsDir)
  .filter((f) => f.endsWith('.js') && fs.statSync(path.join(jsDir, f)).isFile())
  .sort()
  .filter((f) => !(noReplay && replaySrc.includes(f)))
  .forEach((f) => parts.push(fs.readFileSync(path.join(jsDir, f))));

if (!noReplay) parts.push(fs.readFileSync(path.join(root, 'lib', 'UZIP', 'UZIP.js')));

fs.writeFileSync(path.join(out, 'tegaki.js'), Buffer.concat(parts));
fs.copyFileSync(path.join(root, 'css', 'tegaki.css'), path.join(out, 'tegaki.css'));
console.log('Built tegaki.js and copied tegaki.css into renderer/');
