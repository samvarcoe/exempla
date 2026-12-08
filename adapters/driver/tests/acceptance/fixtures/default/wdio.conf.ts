/// <reference types="@wdio/types" />

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd', require: ['./wdio/set-driver.ts'] },
};
