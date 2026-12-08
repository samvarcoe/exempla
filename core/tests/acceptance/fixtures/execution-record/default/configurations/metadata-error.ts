const cause = new TypeError('metadata-cause-breadcrumb');

export default {
    specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' },
    executionRecordFile: process.env.EXECUTION_RECORD_FILE,
    metadata: { failure: Object.assign(new Error('metadata-error-breadcrumb', { cause }), { code: 'E_METADATA', status: 503 }) },
};
