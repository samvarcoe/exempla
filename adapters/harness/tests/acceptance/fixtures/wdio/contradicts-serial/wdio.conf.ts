/// <reference types="@wdio/types" />

// Contradicts the serial mode on the one setting a mode decides.
export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    maxInstances: 2,
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
