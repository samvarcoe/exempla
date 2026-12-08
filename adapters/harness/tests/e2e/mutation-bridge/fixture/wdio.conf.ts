/// <reference types="@wdio/types" />

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./tests/wdio/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
