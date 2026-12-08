/// <reference types="@wdio/types" />

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: [],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
