// Writes dist/bundle.json: the list of web files the Android app downloads for an over-the-air update.
// APP_VERSION   e.g. 1.0.23  (git commit count)
// MIN_NATIVE    lowest Android build number that can run this bundle (last commit touching android/)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = 'dist';
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(dist, p).split('\\').join('/'));
  }
};
walk(dist);

const list = files.filter((f) => f !== 'bundle.json' && f !== 'sw.js').sort();
// Content fingerprints let the app download only the files that changed since the version it runs.
const hashes = Object.fromEntries(list.map((f) => [f, createHash('sha256').update(readFileSync(join(dist, f))).digest('hex').slice(0, 16)]));
const manifest = {
  version: process.env.APP_VERSION || 'dev',
  minNative: Number(process.env.MIN_NATIVE || 0),
  built: new Date().toISOString(),
  files: list,
  hashes,
};
writeFileSync(join(dist, 'bundle.json'), JSON.stringify(manifest, null, 1));
console.log(`bundle.json: v${manifest.version}, ${manifest.files.length} files, needs native build ${manifest.minNative}+`);
