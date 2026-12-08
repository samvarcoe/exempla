import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as fs from 'node:fs';
import * as path from 'node:path';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const packagingDirectory = path.join(repoRoot, '.tmp/packaging');

export const RUNNERS = ['mocha', 'vitest', 'playwright', 'wdio'] as const;
export type Runner = typeof RUNNERS[number];

export const exampleDirectory = (runner: Runner): string => path.join(repoRoot, 'examples', runner);
export const installDirectory = (runner: Runner): string => path.join(packagingDirectory, runner);

export const runnerNamed = (name: string | undefined): Runner => {
    const runner = RUNNERS.find((candidate) => candidate === name);

    if (runner === undefined) {
        throw new Error(`The example has no project for VARIANT_RUNNER "${name}" (runners: ${RUNNERS.join(', ')})`);
    }

    return runner;
};

// On Windows, npm and npx are .cmd shims that Node will only spawn through a
// shell. Every argument passed here is a literal or a repository path, so
// shell interpretation is safe.
const shell = process.platform === 'win32';

export const run = (command: string, args: string[], cwd: string): string => {
    try {
        return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe', shell });
    }
    catch (error) {
        const e = error as { stdout?: string; stderr?: string; message: string };
        throw new Error(`\`${command} ${args.join(' ')}\` failed:\n${e.stdout ?? ''}\n${e.stderr ?? ''}`);
    }
};

export const ensureBuilt = (): void => {
    if (!fs.existsSync(path.join(repoRoot, 'dist/core/src/index.js'))) {
        run('npm', ['run', 'build'], repoRoot);
    }
};

export const manifest = (): string[] => {
    const dryRun = JSON.parse(run('npm', ['pack', '--dry-run', '--json'], repoRoot));

    return dryRun[0].files.map((file: { path: string }) => file.path);
};

const pinned = (name: string, variable: string): string =>
    process.env[variable] ? `${name}@${process.env[variable]}` : name;

// TypeScript stays on the build's major, so the type check tests the shipped declarations, not a newer compiler.
const toolchain: Record<Runner, () => string[]> = {
    mocha: () => [
        pinned('mocha', 'MOCHA_VERSION'), pinned('@types/mocha', 'TYPES_MOCHA_VERSION'),
        'chai', 'typescript@5', '@types/chai',
    ],
    vitest: () => [pinned('vitest', 'VITEST_VERSION'), 'typescript@5'],
    playwright: () => [pinned('@playwright/test', 'PLAYWRIGHT_VERSION'), 'typescript@5'],
    wdio: () => [
        ...['@wdio/cli', '@wdio/local-runner', '@wdio/mocha-framework', '@wdio/spec-reporter'].map((name) => pinned(name, 'WDIO_VERSION')),
        'typescript@5',
    ],
};

const installProject = (runner: Runner, tarball: string): void => {
    const directory = installDirectory(runner);

    fs.cpSync(exampleDirectory(runner), directory, { recursive: true });
    fs.rmSync(path.join(directory, 'node_modules'), { recursive: true, force: true });
    fs.rmSync(path.join(directory, 'output'), { recursive: true, force: true });

    run('npm', ['install', tarball, ...toolchain[runner](), '--no-audit', '--no-fund'], directory);

    // Playwright's browsers install apart from its package, at the build the installed version pins.
    if (runner === 'playwright') {
        run('npx', ['playwright', 'install', 'chromium'], directory);
    }
};

export const install = (): void => {
    ensureBuilt();

    fs.rmSync(packagingDirectory, { recursive: true, force: true });
    fs.mkdirSync(packagingDirectory, { recursive: true });

    const packOutput = run('npm', ['pack', '--pack-destination', packagingDirectory], repoRoot).trim();
    const tarball = path.join(packagingDirectory, packOutput.split('\n').pop()!.trim());

    RUNNERS.forEach((runner) => installProject(runner, tarball));
};

export const ensureInstalled = (runner: Runner): void => {
    if (!fs.existsSync(path.join(installDirectory(runner), 'node_modules/exempla'))) {
        install();
    }
};
