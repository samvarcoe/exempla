// @ts-check
const fs = require('node:fs');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');
const { reporters, Runner } = require('mocha');

// CommonJS exporting the class itself: Mocha's `--reporter` requires the file and constructs its
// export, with no ES module interop. An export assignment admits no other export, so the JSDoc
// names the evidence types inline at each use.

const { EVENT_TEST_PASS, EVENT_TEST_FAIL, EVENT_TEST_PENDING, EVENT_RUN_END } = Runner.constants;

const STATES = /** @type {Record<string, import('../index.js').EvidenceState>} */ ({
    [EVENT_TEST_PASS]: 'passed',
    [EVENT_TEST_FAIL]: 'failed',
    [EVENT_TEST_PENDING]: 'skipped',
});

// Mocha's title path omits the untitled root suite and ends with the test's title. A parallel
// run's runnables arrive deserialised, with their title path but not their parent chain.
/** @param {Mocha.Runnable} runnable @returns {string[]} */
const suitePath = (runnable) => runnable.titlePath().slice(0, -1);

// Mocha reports a failing hook through the same event as a failing test.
/** @param {Mocha.Runnable} runnable @returns {boolean} */
const isHook = (runnable) => /** @type {{ type?: string }} */ (runnable).type === 'hook';

// Mocha reports an error outside any test as a failing runnable at the root, under this title. In a
// parallel run, that is a test file that throws as it loads, or a worker a signal killed.
const OUTSIDE_ANY_TEST = 'Uncaught error outside test suite';

class EvidenceReporter extends reporters.Base {
    /**
     * @param {Runner} runner
     * @param {Mocha.MochaOptions} [options]
     */
    constructor(runner, options) {
        super(runner, options);

        /** @type {import('../index.js').Evidence} */
        const evidence = [];

        /** @type {string[]} */
        const errors = [];

        /**
         * @param {Mocha.Runnable} runnable
         * @param {string} event
         * @param {Error} [error]
         */
        const addVerdict = (runnable, event, error) => {
            if (isHook(runnable)) {
                return;
            }

            /** @type {import('../index.js').Verdict} */
            const verdict = {
                path: suitePath(runnable),
                name: runnable.title,
                state: STATES[event],
            };

            if (error) {
                verdict.reason = stripVTControlCharacters(error.message);
            }

            evidence.push(verdict);
        };

        runner.on(EVENT_TEST_PASS, (test) => addVerdict(test, EVENT_TEST_PASS));
        runner.on(EVENT_TEST_FAIL, (runnable, error) => {
            if (runnable.title === OUTSIDE_ANY_TEST) {
                errors.push(error.message);
                return;
            }

            addVerdict(runnable, EVENT_TEST_FAIL, error);
        });
        runner.on(EVENT_TEST_PENDING, (test) => addVerdict(test, EVENT_TEST_PENDING));

        runner.once(EVENT_RUN_END, () => {
            // Mocha hands `--reporter-option` to the reporter as `reporterOptions`.
            const option = /** @type {{ output?: string }} */ (options?.reporterOptions ?? {});

            if (option.output) {
                fs.mkdirSync(path.dirname(option.output), { recursive: true });
                /** @type {import('../index.js').EvidenceFile} */
                const written = { evidence, errors };
                fs.writeFileSync(option.output, JSON.stringify(written));
            }
        });
    }
}

module.exports = EvidenceReporter;
