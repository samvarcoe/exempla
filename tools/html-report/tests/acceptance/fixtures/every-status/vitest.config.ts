import { defineConfig } from 'vitest/config';
import { exempla } from '#exempla/vitest';

// Setup files load in workers only, so this import loads setup in the main process before the run opens.
import '../../../../../../core/tests/acceptance/fixtures/support/setup.ts';

export default defineConfig({
    plugins: [exempla()],
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        setupFiles: ['../../../../../../core/tests/acceptance/fixtures/support/setup.ts'],
        sequence: { hooks: 'list' },
        retry: 1,
        testTimeout: 200,
    },
});
