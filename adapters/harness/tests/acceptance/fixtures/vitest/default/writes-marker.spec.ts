import * as fs from 'node:fs';
import { describe, it } from 'vitest';

describe('Marker', () => {
    it('the test leaves its mark', () => {
        const marker = process.env.ADAPTERS_FIXTURE_MARKER;

        if (!marker) {
            throw new Error('This fixture leaves a mark and the run named no ADAPTERS_FIXTURE_MARKER');
        }

        fs.writeFileSync(marker, 'the test ran');
    });
});
