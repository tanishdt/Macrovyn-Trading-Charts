import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const chartsDir = path.resolve(__dirname, '..');
const scratchDir =
  process.env.MACROVYN_BUILD_SCRATCH || path.join(os.tmpdir(), 'macrovyn-charts-build');

console.log('--- Macrovyn Charts Sync & Build ---');

if (!fs.existsSync(scratchDir)) {
  fs.mkdirSync(scratchDir, { recursive: true });
}

function copyRecursive(src, dest) {
  const base = path.basename(src);
  if (base === 'node_modules' || base === 'dist' || base === '.git' || base === '.wrangler') return;

  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    for (const file of fs.readdirSync(src)) {
      copyRecursive(path.join(src, file), path.join(dest, file));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

// 1. Sync charts source files to scratch
console.log('Syncing files to fast scratch:', scratchDir);
copyRecursive(chartsDir, scratchDir);

// 2. Ensure dependencies exist inside scratch
if (!fs.existsSync(path.join(scratchDir, 'node_modules'))) {
  console.log('Installing dependencies in scratch...');
  execSync('npm install', { cwd: scratchDir, stdio: 'inherit' });
}

// 2. Run build inside scratch
const cmd = process.argv[2] || 'build';
console.log(`Running "npm run ${cmd}" in scratch...`);
try {
  execSync(`npm run ${cmd}`, { cwd: scratchDir, stdio: 'inherit' });
  console.log(`Successfully completed "npm run ${cmd}"!`);

  // 3. If command was build, sync dist back to chartsDir
  if (cmd === 'build') {
    const scratchDist = path.join(scratchDir, 'dist');
    const targetDist = path.join(chartsDir, 'dist');
    if (fs.existsSync(scratchDist)) {
      console.log('Syncing build output to', targetDist);
      if (fs.existsSync(targetDist)) fs.rmSync(targetDist, { recursive: true, force: true });
      fs.cpSync(scratchDist, targetDist, { recursive: true });
      console.log('Build output successfully synced to workspace!');
    }
  }
} catch (err) {
  console.error('Execution failed:', err.message);
  process.exit(1);
}
