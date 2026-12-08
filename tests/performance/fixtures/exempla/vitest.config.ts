import { defineConfig } from 'vitest/config';
import { exempla } from '#exempla/vitest';

// Loads the setup in the main process too, where setupFiles does not reach.
import './setup.ts';

export default defineConfig({
    plugins: [exempla()],
    test: {
        root: import.meta.dirname,
        dir: '../../../..',
        include: ['.tmp/performance/exempla/specs/*.spec.ts'],
        setupFiles: ['./setup.ts'],
        sequence: { hooks: 'list' },
    },
});
