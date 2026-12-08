/// <reference types="@wdio/types" />

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./selected/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
