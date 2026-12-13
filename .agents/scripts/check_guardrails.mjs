import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');

const SECRET_PATTERNS = [
  new RegExp('-----BEGIN [A-Z ]*' + 'PRIVATE KEY-----'),
  new RegExp('\\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\\b'),
  new RegExp('\\bgithub_pat_[A-Za-z0-9_]{40,}\\b'),
  new RegExp('\\bAKIA[0-9A-Z]{16}\\b'),
];

function walkFiles(dir, extFilter) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || extFilter(full)) {
      results.push(full);
    }
  }
  return results;
}

function lineNumberAt(content, index) {
  let line = 1;
  for (let i = 0; i < index && i < content.length; i += 1) {
    if (content[i] === '\n') line += 1;
  }
  return line;
}

function extractImportsWithLine(content) {
  const results = [];
  const importFromRe = /\b(?:import|export)\s+(?:type\s+)?[\s\S]*?\bfrom\s+(['"])([^'"]+)\1/g;
  const sideEffectImportRe = /^\s*import\s+(['"])([^'"]+)\1/gm;
  let m;
  while ((m = importFromRe.exec(content)) !== null) {
    results.push({ spec: m[2], line: lineNumberAt(content, m.index) });
  }
  while ((m = sideEffectImportRe.exec(content)) !== null) {
    results.push({ spec: m[2], line: lineNumberAt(content, m.index) });
  }
  return results;
}

function skipBalancedParens(text, openParenIdx) {
  let depth = 0;
  let quote = null;
  for (let i = openParenIdx; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function readStringLiteral(text, startIdx) {
  let i = startIdx;
  while (i < text.length && /\s/.test(text[i])) i += 1;
  if (text[i] !== '(') return null;
  i += 1;
  while (i < text.length && /\s/.test(text[i])) i += 1;
  const quote = text[i];
  if (quote !== "'" && quote !== '"' && quote !== '`') return null;
  i += 1;
  let value = '';
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') {
      value += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === quote) {
      return value;
    }
    value += ch;
    i += 1;
  }
  return null;
}

function extractVitestTitles(content) {
  const titles = [];
  const tokenRe = /\b(?:it|test)\b/g;
  let m;
  while ((m = tokenRe.exec(content)) !== null) {
    const line = lineNumberAt(content, m.index);
    let cursor = m.index + m[0].length;
    while (cursor < content.length && /\s/.test(content[cursor])) cursor += 1;

    if (content.slice(cursor, cursor + 5) === '.each') {
      cursor += 5;
      while (cursor < content.length && /\s/.test(content[cursor])) cursor += 1;
      if (content[cursor] !== '(') continue;
      const afterEach = skipBalancedParens(content, cursor);
      if (afterEach === -1) continue;
      const title = readStringLiteral(content, afterEach);
      if (title !== null) titles.push({ title, line });
    } else if (content[cursor] === '(') {
      const title = readStringLiteral(content, cursor);
      if (title !== null) titles.push({ title, line });
    }
  }
  return titles;
}

const errors = [];

// 1. Check tracked/staged .env files via git (if git is available).
try {
  const tracked = execFileSync('git', ['-C', REPO_ROOT, 'ls-files'], { encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  for (const rel of tracked) {
    const base = path.posix.basename(rel.replace(/\\/g, '/'));
    if (base.startsWith('.env') && base !== '.env.example' && base !== '.env.sample' && base !== '.env.template') {
      errors.push(`Forbidden tracked environment file: ${rel}`);
    }
  }
} catch {
  // Ignore if git binary is unavailable in minimal environment.
}

// 2. Scan TypeScript source and test files for secrets, Clean Architecture boundaries, and UC-B06 route safety.
const tsFiles = [
  ...walkFiles(path.join(REPO_ROOT, 'src'), (f) => f.endsWith('.ts') && !f.includes(`${path.sep}generated${path.sep}`)),
  ...walkFiles(path.join(REPO_ROOT, 'tests'), (f) => f.endsWith('.ts')),
];

const outerPackageOrLayerRe =
  /^(?:express|cors|helmet|zod|jsonwebtoken|@node-rs\/argon2|@prisma\/client)(?:\/|$)|generated\/prisma|(?:^|\/)(?:adapters|infrastructure)(?:\/|$)/;

for (const file of tsFiles) {
  const rel = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');

  for (const re of SECRET_PATTERNS) {
    if (re.test(content)) {
      errors.push(`${rel}: potential hardcoded secret matching ${re}`);
    }
  }

  if (rel.startsWith('src/domain/') || rel.startsWith('src/application/')) {
    const imports = extractImportsWithLine(content);
    for (const { spec, line } of imports) {
      const forbiddenInDomain = rel.startsWith('src/domain/') && /(?:^|\/)application(?:\/|$)/.test(spec);
      if (outerPackageOrLayerRe.test(spec) || forbiddenInDomain) {
        errors.push(`${rel}:${line}: Clean Architecture violation (${spec})`);
      }
    }
  }

  if (rel === 'src/app.ts' || rel === 'src/adapters/controllers/level_controller.ts') {
    if (/\.\s*(?:post|put|patch|delete)\s*\(\s*['"`]\/levels\b/i.test(content)) {
      errors.push(`${rel}: UC-B06 violation — public write route on /levels must not be exposed`);
    }
  }
}

// 3. Enforce should_[expected_result]_when_[condition] across all *.test.ts files.
const testFiles = walkFiles(path.join(REPO_ROOT, 'tests'), (f) => f.endsWith('.test.ts'));
for (const file of testFiles) {
  const rel = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  const titles = extractVitestTitles(content);

  for (const { title, line } of titles) {
    if (!title.startsWith('should_')) {
      errors.push(`${rel}:${line}: test name "${title}" must start with "should_"`);
    }
  }
}

if (errors.length > 0) {
  console.error('HexaBlock Backend Guardrail Check FAILED:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`HexaBlock Backend Guardrails OK (${tsFiles.length} TypeScript files, ${testFiles.length} test suites checked).`);
