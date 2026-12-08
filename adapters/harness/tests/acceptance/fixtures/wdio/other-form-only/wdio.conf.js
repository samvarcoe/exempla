export const config = {
    runner: 'local',
    specs: ['./**/*.spec.ts'],
    capabilities: [{ browserName: 'chrome' }],
    framework: 'mocha',
    mochaOpts: { ui: 'bdd' },
};
