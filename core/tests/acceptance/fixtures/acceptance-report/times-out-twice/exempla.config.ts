import type { Configuration } from '#exempla';

export default { specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' }, executionRecordFile: process.env.EXECUTION_RECORD_FILE } satisfies Configuration;
