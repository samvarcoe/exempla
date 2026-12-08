import type { Configuration } from '#exempla';

const tagExpression = await new Promise<string>((resolve) => {
    setImmediate(() => resolve('@awaited'));
});

export default { specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' }, tagExpression } satisfies Configuration;
