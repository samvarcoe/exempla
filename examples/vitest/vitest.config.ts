import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';
import { exempla } from 'exempla/vitest';

// Per-process setup. It is imported here for the main process, and named in
// `setupFiles` for every worker, since Vitest runs setup files in workers only.
import './setup.ts';

export default defineConfig(({ mode }) => ({
    plugins: [exempla()],
    // Vite resolves `#` imports itself, ignoring Node's `--conditions`. So `--mode broken` adds the condition here.
    ssr: { resolve: { conditions: mode === 'broken' ? ['broken', ...defaultServerConditions] : [...defaultServerConditions] } },
    test: {
        include: ['tests/**/*.spec.ts'],
        setupFiles: ['./setup.ts'],
        // Exempla requires after-hooks in registration order.
        sequence: { hooks: 'list' },
    },
}));
