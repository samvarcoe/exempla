import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';

const MOCHA = createRequire(import.meta.url).resolve('mocha/bin/mocha.js');

interface DryRun {
    tests: { fullTitle: string }[];
    pending: { fullTitle: string }[];
}

export const listTests = (mochaConfiguration: string | undefined): string[] => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mutation-gate-'));
    const output = path.join(directory, 'tests.json');

    try {
        const listing = spawnSync(process.execPath, [
            MOCHA,
            ...mochaConfiguration === undefined ? [] : ['--config', mochaConfiguration],
            '--dry-run',
            '--no-parallel',
            '--reporter', 'json',
            '--reporter-option', `output=${output}`,
        ], { encoding: 'utf8' });

        if (listing.status !== 0 || !fs.existsSync(output)) {
            throw new Error(`Listing the variant matrix's tests failed:\n${listing.stdout}${listing.stderr}`);
        }

        const { tests, pending } = JSON.parse(fs.readFileSync(output, 'utf8')) as DryRun;
        // A skipped test runs on no variant, so it is on no list.
        const skipped = new Set(pending.map((test) => test.fullTitle));

        return tests.map((test) => test.fullTitle).filter((title) => !skipped.has(title));
    }
    finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
};

// A full title leads with the variant it ran on: `[mocha:serial] …`.
export const runnerVariantOf = (title: string): string | undefined => /^\[([^\]]+)\] /.exec(title)?.[1];
