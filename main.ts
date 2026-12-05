// main.ts — the hand-in program for the Starlight Prospector entry.
// It copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts. Standard library only, fully deterministic:
// two runs write byte-identical output.

import { cp, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

await mkdir(outputDir, { recursive: true });

// Fail fast with a clear message if the repo layout is wrong, instead
// of handing the grader a half-empty output directory.
const indexStat = await stat(join(repoRoot, "game", "index.html")).catch(() => null);
if (!indexStat || !indexStat.isFile()) {
  throw new Error("game/index.html is missing — refusing to write an empty entry");
}

await cp(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
await cp(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outputDir, caps);
await writeFile(join(outputDir, "dossier.json"), dossier);
