import { defineConfig } from 'vitest/config';
import { exempla } from '#exempla/vitest';

// Setup files load in workers only, so this import loads setup in the main process before the run opens.
import '../../support/setup.ts';

// No hook order set: Vitest's default, 'stack' (verified on 5.0.2), runs after-hooks in reverse.
export default defineConfig({
    plugins: [exempla()],
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        setupFiles: ['../../support/setup.ts'],
    },
});
