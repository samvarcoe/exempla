/// <reference types="@wdio/types" />

// Contradicts the parallel mode on the one setting a mode decides.
export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    maxInstances: 1,
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
