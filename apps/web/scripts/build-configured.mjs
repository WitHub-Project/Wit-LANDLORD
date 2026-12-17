// E2E 用: 解析・お問い合わせの送り先を設定した版を dist-configured に作る（送り先は E2E の中でまねる）
import { execSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const env = {
  ...process.env,
  VITE_COLLECT_URL: '/collect',
  VITE_CONTACT_URL: '/contact',
  VITE_CONTACT_EMAIL: 'contact@example.invalid',
  OUT_DIR: 'dist-configured',
};
execSync('npx vite build --outDir dist-configured', { cwd, env, stdio: 'inherit' });
execSync('node scripts/prerender.mjs', { cwd, env, stdio: 'inherit' });
execSync('node scripts/postbuild.mjs', { cwd, env, stdio: 'inherit' });
