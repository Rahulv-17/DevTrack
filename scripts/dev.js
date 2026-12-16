const { spawn, execFileSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const services = [
  { name: 'backend', prefix: '[backend] ', cwd: path.join(rootDir, 'backend') },
  { name: 'frontend', prefix: '[frontend]', cwd: path.join(rootDir, 'frontend') },
];

const children = [];
let shuttingDown = false;

function pipePrefixed(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) target.write(`${prefix} ${buffer}\n`);
  });
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (isWindows) {
    try {
      execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } catch {
      // Process already exited.
    }
  } else {
    child.kill('SIGTERM');
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killTree(child);
  }
  process.exit(exitCode);
}

for (const svc of services) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: svc.cwd,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWindows,
  });

  children.push(child);
  pipePrefixed(child.stdout, svc.prefix, process.stdout);
  pipePrefixed(child.stderr, svc.prefix, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`${svc.prefix} exited with code ${code ?? 0}`);
      shutdown(code || 1);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
