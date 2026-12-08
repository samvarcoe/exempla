import { defineConfig } from 'vitest/config';

// Hook order and setup file match the Exempla load's, so the two differ by Exempla alone.
export default defineConfig({
    test: {
        root: import.meta.dirname,
        dir: '../../../../..',
        include: ['tests/performance/fixtures/baseline/vitest/template.spec.ts', '.tmp/performance/baseline/vitest/specs/*.spec.ts'],
        setupFiles: ['./setup.ts'],
        sequence: { hooks: 'list' },
    },
});
