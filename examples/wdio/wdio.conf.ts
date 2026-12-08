// The testrunner loads this file in its launcher and in every worker before any test file. Per-process
// setup comes first; Exempla's service opens the run in the launcher.
import './setup.ts';
import { exempla } from 'exempla/wdio';
import { site } from '#site';

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./tests/**/*.spec.ts'],
    baseUrl: site,
    capabilities: [{ browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } }],
    framework: 'mocha',
    services: [exempla()],
    reporters: ['spec'],
    logLevel: 'warn',
};
