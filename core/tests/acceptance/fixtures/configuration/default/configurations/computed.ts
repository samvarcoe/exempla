import type { Configuration } from '#exempla';

export default {
    specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' },
    tagExpression: `@${process.env.SELECTED_TAG}`,
} satisfies Configuration;
