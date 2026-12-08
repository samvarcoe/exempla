const metadata: Record<string, unknown> = { environment: 'staging' };
metadata.self = metadata;

export default { specification: { requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' }, metadata };
