// Mocha gives a test no resolved options, but stamps MOCHA_WORKER_ID on every worker it launches (11.7.6).
// The harness launches the runner without one, so the variable means parallel.
const mode = process.env.MOCHA_WORKER_ID === undefined ? 'serial' : 'parallel';

describe('Runner variant', () => {
    it(`mode: ${mode}, VARIANT_RUNNER: ${process.env.VARIANT_RUNNER}, VARIANT_MODE: ${process.env.VARIANT_MODE}`, () => {
    });
});
