/// <reference types="@wdio/types" />
// The testrunner loads its configuration in the launcher and every worker before any test file. Setup loads
// first, so the run opens under its clock and console level.
import '../support/setup.ts';
import { exempla } from '#exempla/wdio';

export const config: WebdriverIO.Config = {
    runner: 'local',
    // Covers the files outside the test set too, so the runner loads each one the spec names.
    specs: ['./**/*.spec.ts', './**/*.test.ts', './**/*.SPEC.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    services: [exempla()],
};
