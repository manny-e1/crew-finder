import { spawn } from 'node:child_process';

const services = [
  ['api', ['run', 'dev', '--prefix', 'apps/api']],
  ['web', ['run', 'start', '--prefix', 'apps/web']],
];

const children = services.map(([name, args]) => {
  const child = spawn('npm', args, { stdio: 'inherit' });
  child.on('error', (error) => {
    process.stderr.write(`${name} failed to start: ${error.message}\n`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code ?? 1);
  });
  return child;
});

let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  process.exitCode = exitCode;
}

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));
