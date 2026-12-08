import { defineConfig } from 'vitest/config';

// Contradicts the non-isolated mode on every setting a mode decides.
export default defineConfig({
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        globalSetup: ['../support/provide-settings.ts'],
        pool: 'threads',
        isolate: true,
        fileParallelism: true,
        maxWorkers: 2,
        sequence: { concurrent: true },
    },
});
