/// <reference types="@wdio/types" />

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./template.spec.ts', '../../../../../.tmp/performance/baseline/wdio/specs/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
};
