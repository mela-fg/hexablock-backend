import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function getCurrentBranch(cmd) {
  let targetDir = REPO_ROOT;
  const dirMatch = String(cmd ?? '').match(/\bgit\s+-C\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i);
  if (dirMatch) {
    const rawDir = dirMatch[1] ?? dirMatch[2] ?? dirMatch[3];
    targetDir = path.resolve(process.cwd(), rawDir);
  }
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: targetDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function isProtectedBranch(branch) {
  return branch === 'main' || branch === 'master';
}

function respond(decision, reason) {
  const payload = reason ? { decision, reason } : { decision };
  process.stdout.write(`${JSON.stringify(payload)}\n`);
  process.exit(0);
}

function normalizePath(p) {
  return String(p ?? '').replace(/\\/g, '/');
}

function isBlockedEnvPath(filePath) {
  const base = path.posix.basename(normalizePath(filePath));
  if (!base.startsWith('.env')) return false;
  return base !== '.env.example' && base !== '.env.sample' && base !== '.env.template';
}

const SECRET_PATTERNS = [
  new RegExp('-----BEGIN [A-Z ]*' + 'PRIVATE KEY-----'),
  new RegExp('\\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\\b'),
  new RegExp('\\bgithub_pat_[A-Za-z0-9_]{40,}\\b'),
  new RegExp('\\bAKIA[0-9A-Z]{16}\\b'),
];

function findSecret(text) {
  for (const re of SECRET_PATTERNS) {
    if (re.test(text)) return re.toString();
  }
  return null;
}

function checkCommand(cmd) {
  const text = String(cmd ?? '');

  // Force-push & protected-branch push policy
  if (/\bgit\b[\s\S]*\bpush\b/i.test(text)) {
    const withoutLease = text.replace(/--force-with-lease(?:=\S+)?/g, '');
    if (/(?:^|\s)(?:--force|-f)(?:\s|$)/.test(withoutLease)) {
      return 'Blocked destructive git push (--force / -f). Use --force-with-lease on feature branches only.';
    }
    if (/(?:^|\s|:)(?:refs\/heads\/)?(?:main|master)(?:\s|$)/i.test(text)) {
      return 'Blocked direct git push targeting protected branch main/master. Push a feature branch and open a Pull Request instead.';
    }
    const afterPush = text.replace(/^[\s\S]*?\bgit\b[\s\S]*?\bpush\b/i, '').trim();
    const nonFlagArgs = afterPush
      .split(/\s+/)
      .filter((tok) => tok && !tok.startsWith('-'));
    if (nonFlagArgs.length <= 1) {
      const branch = getCurrentBranch(text);
      if (isProtectedBranch(branch)) {
        return `Blocked direct git push from protected branch "${branch}". Switch to a feature branch and open a Pull Request instead.`;
      }
    }
  }

  if (/\bgit\b[\s\S]*\breset\s+--hard\b/i.test(text)) {
    return 'Blocked destructive git reset --hard.';
  }
  if (/\bgit\b[\s\S]*\bclean\s+-[a-z]*f/i.test(text)) {
    return 'Blocked destructive git clean -f.';
  }
  if (/\bgit\b[\s\S]*\bcommit\b/i.test(text)) {
    if (/--no-verify\b/i.test(text)) {
      return 'Blocked git commit --no-verify (pre-commit guardrails must run).';
    }
    const branch = getCurrentBranch(text);
    if (isProtectedBranch(branch)) {
      return `Blocked direct git commit on protected branch "${branch}". Create and switch to a dedicated branch first (e.g., git checkout -b feat/<slug>).`;
    }
  }
  if (/\bgit\b[\s\S]*\badd\b[\s\S]*(?:^|\s|\/|\\)\.env(?:\s|$)/i.test(text)) {
    return 'Blocked staging .env file.';
  }
  if (/\bprisma\s+migrate\s+reset\b/i.test(text)) {
    return 'Blocked destructive prisma migrate reset.';
  }
  if (/\bDROP\s+(?:DATABASE|TABLE)\b/i.test(text)) {
    return 'Blocked destructive SQL DROP DATABASE / DROP TABLE command.';
  }

  return null;
}

function extractAddedText(args) {
  const chunks = [];
  if (typeof args?.Content === 'string') chunks.push(args.Content);
  if (typeof args?.Replacement === 'string') chunks.push(args.Replacement);
  if (Array.isArray(args?.Edits)) {
    for (const edit of args.Edits) {
      if (typeof edit?.Replacement === 'string') chunks.push(edit.Replacement);
    }
  }
  return chunks.join('\n');
}

function extractImportSpecifiers(content) {
  const specs = [];
  const importFromRe = /\b(?:import|export)\s+(?:type\s+)?[\s\S]*?\bfrom\s+(['"])([^'"]+)\1/g;
  const sideEffectImportRe = /^\s*import\s+(['"])([^'"]+)\1/gm;
  let m;
  while ((m = importFromRe.exec(content)) !== null) {
    specs.push(m[2]);
  }
  while ((m = sideEffectImportRe.exec(content)) !== null) {
    specs.push(m[2]);
  }
  return specs;
}

function checkArchitectureAndRoutes(filePath, content) {
  const norm = normalizePath(filePath);
  const specs = extractImportSpecifiers(content);

  const outerPackageOrLayerRe =
    /^(?:express|cors|helmet|zod|jsonwebtoken|@node-rs\/argon2|@prisma\/client)(?:\/|$)|generated\/prisma|(?:^|\/)(?:adapters|infrastructure)(?:\/|$)/;

  if (norm.includes('/src/domain/')) {
    for (const spec of specs) {
      if (outerPackageOrLayerRe.test(spec) || /(?:^|\/)application(?:\/|$)/.test(spec)) {
        return `Clean Architecture violation in src/domain/: forbidden outer import ("${spec}").`;
      }
    }
  }

  if (norm.includes('/src/application/')) {
    for (const spec of specs) {
      if (outerPackageOrLayerRe.test(spec)) {
        return `Clean Architecture violation in src/application/: forbidden outer import ("${spec}").`;
      }
    }
  }

  if (norm.endsWith('/src/app.ts') || norm.endsWith('/src/adapters/controllers/level_controller.ts')) {
    if (/\.\s*(?:post|put|patch|delete)\s*\(\s*['"`]\/levels\b/i.test(content)) {
      return 'Security guardrail violation (UC-B06): UpsertLevelUseCase is internal-only; public write routes on /levels must not be exposed.';
    }
  }

  return null;
}

let rawInput = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  rawInput += chunk;
});
process.stdin.on('end', () => {
  try {
    const payload = rawInput.trim() ? JSON.parse(rawInput) : {};
    const toolName = payload?.toolCall?.name ?? '';
    const args = payload?.toolCall?.args ?? {};

    if (toolName === 'run_command') {
      const reason = checkCommand(args.CommandLine);
      if (reason) respond('deny', reason);
      respond('allow');
    }

    if (toolName === 'write_file' || toolName === 'edit_file') {
      const targetPath = normalizePath(args.Path);
      if (isBlockedEnvPath(targetPath)) {
        respond('deny', `Writing or editing ${path.posix.basename(targetPath)} is blocked by secret-hygiene guardrails.`);
      }

      const addedText = extractAddedText(args);
      if (!targetPath.includes('/.agents/scripts/')) {
        const secret = findSecret(addedText);
        if (secret) {
          respond('deny', 'Potential hardcoded secret or private key detected in file edit.');
        }
      }

      const violation = checkArchitectureAndRoutes(targetPath, addedText);
      if (violation) {
        respond('deny', violation);
      }
    }

    respond('allow');
  } catch {
    respond('allow');
  }
});
