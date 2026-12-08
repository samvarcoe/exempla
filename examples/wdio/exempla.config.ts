import type { Configuration } from 'exempla';

export default {
    specification: {
        requirements: 'requirements/**/*.feature',
        tests: 'tests/**/*.spec.ts',
    },
    executionRecordFile: 'output/acceptance.jsonl',
    metadata: { environment: 'local', runType: 'example' },
    ...(process.env.TAGS ? { tagExpression: process.env.TAGS } : {}),
} satisfies Configuration;
