import type { Configuration } from '#exempla';

// No executionRecordFile: a record written regardless would land in this directory, which the spec lists.
export default { specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' } } satisfies Configuration;
