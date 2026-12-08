import type { Configuration } from '#exempla';

export default {
    tagExpression: process.env.TAG_EXPRESSION,
    executionRecordFile: process.env.EXECUTION_RECORD_FILE,
    specification: {
        requirements: process.env.REQUIREMENTS ?? 'requirements/**/*.feature',
        tests: process.env.TESTS ?? 'tests/**/*.spec.ts',
    },
} satisfies Configuration;
