/// <reference types="@wdio/types" />
// The testrunner loads its configuration in the launcher and every worker before any test file. Setup loads
// first, so the run opens under its clock and console level.
import '../../support/setup.ts';
import { exempla } from '#exempla/wdio';

// A framework the testrunner offers beside Mocha. The refusal comes before any worker would load it.
export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'jasmine',
    services: [exempla()],
};
