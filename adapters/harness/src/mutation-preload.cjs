'use strict';

// NODE_OPTIONS loads this before any loader, so it imports nothing. It spells its environment
// variables as mutation-bridge.ts declares them. It spells Stryker's namespace as Stryker 9.6.1's
// instrumented code expects it (adapters/README.md, Gotchas).
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { parentPort } = require('node:worker_threads');

const coverageFile = process.env.STRYKER_COVERAGE_FILE;

if (coverageFile) {
    const namespace = globalThis.__stryker__ ??= {};

    if (process.env.STRYKER_HIT_LIMIT !== undefined) {
        namespace.hitLimit = Number(process.env.STRYKER_HIT_LIMIT);
        namespace.hitCount = 0;
    }

    if (process.env.STRYKER_CURRENT_TEST_ID !== undefined) {
        namespace.currentTestId = process.env.STRYKER_CURRENT_TEST_ID;
    }

    const id = randomUUID();
    let written;

    const writeCoverage = () => {
        const line = JSON.stringify({ process: id, hitCount: namespace.hitCount, mutantCoverage: namespace.mutantCoverage });

        if (line !== written) {
            fs.appendFileSync(coverageFile, `${line}\n`);
            written = line;
        }
    };

    // Vitest ends a fork by a signal and a thread by termination, neither raising the exit event
    // (5.0.2). So a process also writes before every message it sends its parent.
    const writingFirst = (target, method) => {
        const send = target[method];

        target[method] = function (...args) {
            writeCoverage();
            return send.apply(this, args);
        };
    };

    if (process.send) {
        writingFirst(process, 'send');
    }

    if (parentPort) {
        writingFirst(parentPort, 'postMessage');
    }

    process.on('exit', writeCoverage);
}
