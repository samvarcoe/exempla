import { defineConfig } from 'vitest/config';

// Contradicts the threads mode on every setting a mode decides.
export default defineConfig({
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        globalSetup: ['../support/provide-settings.ts'],
        pool: 'forks',
        isolate: false,
        fileParallelism: false,
        maxWorkers: 1,
        sequence: { concurrent: true },
    },
});
