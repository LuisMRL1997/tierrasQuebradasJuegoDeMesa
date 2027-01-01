import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { arrange } from './arrange.mjs';
import { mix, wav } from './mixer.mjs';
import { scores } from './scores.mjs';
import { arrangeClass } from './class-arrange.mjs';
import { classScores } from './class-scores.mjs';

function encode(score, directory, input, pcm) {
  const result = spawnSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'wav', '-i', input,
    '-codec:a', 'libmp3lame', '-b:a', '112k', '-metadata', `title=${score.title}`,
    '-metadata', 'album=Tierras Quebradas', '-metadata', 'artist=Tierras Quebradas',
    resolve(directory, `${score.name}.mp3`)
  ], { input: pcm, stdio: [pcm ? 'pipe' : 'ignore', 'ignore', 'inherit'] });
  if (result.error || result.status !== 0) throw new Error(`No se pudo codificar ${score.name}: ${result.error ?? result.status}`);
}

function findPython3() {
  for (const [command, ...args] of [['python3'], ['python'], ['py', '-3']]) {
    const version = spawnSync(command, [...args, '--version'], { encoding: 'utf8' });
    if (version.status === 0 && /^Python 3\./m.test(`${version.stdout}\n${version.stderr}`)) {
      return [command, args];
    }
  }
  throw new Error('El combate del Arcanista requiere Python 3 (python3, python o py -3).');
}

function renderArcanista(score, directory, wavDirectory) {
  const [python, args] = findPython3();
  const temporary = wavDirectory ? null : mkdtempSync(join(tmpdir(), 'tq-arcanista-'));
  try {
    const master = resolve(wavDirectory ?? temporary, `${score.name}.wav`);
    const script = fileURLToPath(new URL('./arcanista-combat.py', import.meta.url));
    const result = spawnSync(python, [...args, script, master], { stdio: 'inherit' });
    if (result.error || result.status !== 0) throw new Error('El combate del Arcanista requiere Python 3, NumPy y SciPy.');
    encode(score, directory, master);
    console.log(`${score.name}.mp3 · ${score.title}`);
  } finally {
    if (temporary) rmSync(temporary, { recursive: true, force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  const wavOption = args.find(arg => arg.startsWith('--wav-dir='));
  const wavDirectory = wavOption?.slice('--wav-dir='.length);
  const names = args.filter(arg => arg !== wavOption);
  const allScores = [...scores, ...classScores];
  const selection = names.length ? allScores.filter(score => names.includes(score.name)) : allScores;
  if ((names.length && selection.length !== new Set(names).size) || (wavOption && !wavDirectory)) {
    throw new Error('Uso: node scripts/audio/compose-soundtrack.mjs [--wav-dir=directorio] [nombre-de-pista ...]');
  }
  const ffmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (ffmpeg.error || ffmpeg.status !== 0) throw new Error('Se necesita ffmpeg con libmp3lame.');
  if (wavDirectory) mkdirSync(wavDirectory, { recursive: true });
  const directory = fileURLToPath(new URL('../../assets/audio/music/', import.meta.url));
  mkdirSync(directory, { recursive: true });
  for (const score of selection) {
    if (score.name === 'class-arcanista-combat') {
      renderArcanista(score, directory, wavDirectory);
      continue;
    }
    const arrangement = score.cls ? arrangeClass(score) : arrange(score);
    const pcm = wav(mix(arrangement, score.loop));
    if (wavDirectory) writeFileSync(resolve(wavDirectory, `${score.name}.wav`), pcm);
    encode(score, directory, 'pipe:0', pcm);
    console.log(`${score.name}.mp3 · ${arrangement.seconds.toFixed(2)} s · ${score.title}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
