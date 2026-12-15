#!/usr/bin/env node
/**
 * Load a local env profile, then run a command.
 *
 * Profiles (repo-root files; gitignored — copy from .env.example):
 *   development → .env.development
 *   local       → .env.local
 *   production  → .env
 *
 * Usage:
 *   node scripts/run-with-env.js development -- npm run start:dev --workspace=@shlenpower/api
 *   node scripts/run-with-env.js local -- npm run dev --workspace=@shlenpower/web
 *
 * Already-set process.env keys win (Docker / Render / CI inject vars and are never overwritten).
 * Missing profile files are OK — defaults in code still apply.
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PROFILE_FILES = {
  development: '.env.development',
  local: '.env.local',
  production: '.env',
};

const ALIASES = {
  dev: 'development',
  development: 'development',
  local: 'local',
  prod: 'production',
  production: 'production',
};

function normalizeProfile(raw) {
  const key = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^--/, '');
  return ALIASES[key] || null;
}

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) {
    return { loaded: false, keys: [] };
  }
  const text = fs.readFileSync(filePath, 'utf8');
  const keys = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
      keys.push(key);
    }
  }
  return { loaded: true, keys };
}

function redactHost(url) {
  if (!url) {
    return '(unset)';
  }
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.hostname}${u.port ? `:${u.port}` : ''}`;
  } catch {
    return '(unparseable)';
  }
}

const argv = process.argv.slice(2);
const dash = argv.indexOf('--');
if (dash === -1 || dash === argv.length - 1) {
  console.error(
    'Usage: node scripts/run-with-env.js <development|local|production> -- <command> [args...]',
  );
  process.exit(1);
}

const profile = normalizeProfile(argv[0]);
if (!profile || dash !== 1) {
  console.error(
    'First argument must be a profile: development | local | production (or dev | local | prod).',
  );
  process.exit(1);
}

const cmd = argv[dash + 1];
const cmdArgs = argv.slice(dash + 2);
const rootDir = path.join(__dirname, '..');
const envFile = path.join(rootDir, PROFILE_FILES[profile]);
const result = loadDotEnv(envFile);

process.env.SHLENPOWER_ENV = profile;

console.log(
  `[shlenpower-env] profile=${profile} file=${PROFILE_FILES[profile]} ${
    result.loaded ? `loaded (${result.keys.length} keys)` : 'missing (using process env / defaults)'
  }`,
);
console.log(
  `[shlenpower-env] DATABASE_URL host=${redactHost(process.env.DATABASE_URL)} REDIS=${redactHost(
    process.env.REDIS_URL,
  )} NEXT_PUBLIC_API_URL=${process.env.NEXT_PUBLIC_API_URL ?? '(unset)'}`,
);
console.log(`[shlenpower-env] running → ${cmd} ${cmdArgs.join(' ')}`);

// No shell: args stay argv-safe (Docker/Render do not use this runner).
const child = spawn(cmd, cmdArgs, {
  stdio: 'inherit',
  env: process.env,
  cwd: rootDir,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
