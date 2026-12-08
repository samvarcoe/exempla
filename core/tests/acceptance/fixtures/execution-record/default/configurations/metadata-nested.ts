export default {
    specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' },
    executionRecordFile: process.env.EXECUTION_RECORD_FILE,
    metadata: {
        environment: 'staging',
        runType: 'smoke',
        browser: { name: 'chrome', channel: 'beta' },
        platforms: ['macos', 'linux'],
        licensed: true,
        shard: 2,
        gateway: null,
    },
};
