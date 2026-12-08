/// <reference types="@wdio/types" />
// The testrunner loads its configuration in the launcher and every worker before any test file. Setup loads
// first, so the run opens under its clock and console level.
import '../../../../../../core/tests/acceptance/fixtures/support/setup.ts';
import { exempla } from '#exempla/wdio';

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { retries: 1, timeout: 200 },
    services: [exempla()],
};
