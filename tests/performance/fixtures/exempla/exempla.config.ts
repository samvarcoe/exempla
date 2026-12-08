import type { Configuration } from '#exempla';

const load = '../../../../.tmp/performance/exempla';

export default {
    specification: {
        requirements: `${load}/requirements/**/*.feature`,
        tests: `${load}/specs/**/*.spec.ts`,
    },
    executionRecordFile: '../../../../.tmp/performance/output/report.jsonl',
} satisfies Configuration;
