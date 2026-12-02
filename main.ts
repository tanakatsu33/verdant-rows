// Verdant Rows — the make.fun hand-in program (Node 22, standard library only). It copies the
// static game in game/ and the cover screenshots in screenshots/ into the output directory, then
// writes output/dossier.json with the vendored make.fun library (vendor/makefun-game.ts), which
// is the summary a reviewer and the scorer read. game/ is a plain offline 2D canvas game, no
// external library, no network request.
//
// Serve it locally first with `node serve.ts`, then open http://localhost:8080 to play it.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });

mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// These mirror the scorer's own gate.json: only text_max_bytes shapes the dossier's text, the
// rest only refuse an entry the scorer would refuse anyway (4 screenshots at 256 KiB each at
// most; game/ at 993 files or 48 MiB at most; no game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes).`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  if (err.limit) console.error(`  (over the "${err.limit}" cap)`);
  process.exitCode = 1;
}
