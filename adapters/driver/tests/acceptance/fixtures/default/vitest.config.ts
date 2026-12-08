import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        root: import.meta.dirname,
        include: ['**/*.spec.ts'],
        setupFiles: ['./vitest/set-driver.ts'],
        // After-hooks in registration order, as Exempla's Vitest entry point requires.
        sequence: { hooks: 'list' },
    },
});
