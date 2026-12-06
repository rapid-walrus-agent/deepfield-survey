import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const baseDir = dirname(fileURLToPath(import.meta.url));
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageGame(): void {
  mkdirSync(destDir, { recursive: true });

  const gameSource = join(baseDir, 'game');
  const gameTarget = join(destDir, 'game');
  cpSync(gameSource, gameTarget, { recursive: true });

  const screenshotsTarget = join(destDir, 'screenshots');
  mkdirSync(screenshotsTarget, { recursive: true });
  const screenshotsSource = join(baseDir, 'screenshots');
  if (existsSync(screenshotsSource)) {
    cpSync(screenshotsSource, screenshotsTarget, { recursive: true });
  }

  try {
    const dossier = buildDossier(destDir, caps);
    writeFileSync(join(destDir, 'dossier.json'), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Dossier error: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

packageGame();
