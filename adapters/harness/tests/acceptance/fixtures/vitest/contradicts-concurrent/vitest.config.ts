import { defineConfig } from 'vitest/config';

// Contradicts the concurrent mode on every setting a mode decides.
export default defineConfig({
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        globalSetup: ['../support/provide-settings.ts'],
        pool: 'threads',
        isolate: false,
        fileParallelism: false,
        maxWorkers: 1,
        sequence: { concurrent: false },
    },
});
