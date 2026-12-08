import * as fs from 'node:fs';
import * as path from 'node:path';

// Misses one collision: Playwright reads a `.` in a named path as any character.

const FIXTURE_ROOTS = ['adapters', 'core/tests/acceptance/fixtures', 'tools'];
const CONFIGURATIONS = ['.mocharc.json', 'vitest.config.ts', 'playwright.config.ts', 'wdio.conf.ts'];

const walk = (directory: string): string[] => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);

    if (entry.name === 'node_modules') {
        return [];
    }

    return entry.isDirectory() ? walk(entryPath) : [entryPath];
});

const files = FIXTURE_ROOTS.flatMap(walk);

const isFixtureConfiguration = (file: string): boolean =>
    CONFIGURATIONS.includes(path.basename(file)) && file.split(path.sep).includes('fixtures');

const projects = [...new Set(files.filter(isFixtureConfiguration).map(path.dirname))];

const collisions = projects.flatMap((project) => {
    const specs = files
        .filter((file) => file.startsWith(`${project}${path.sep}`) && file.endsWith('.spec.ts'))
        .map((file) => path.relative(project, file).split(path.sep).join('/'));

    return specs.flatMap((named) => specs
        .filter((other) => other !== named && other.toLowerCase().includes(named.toLowerCase()))
        .map((other) => `${project}: naming ${named} also runs ${other}`));
});

if (collisions.length > 0) {
    console.error(`Test file paths contained in another's path in the same project:\n${collisions.join('\n')}`);
    process.exit(1);
}
