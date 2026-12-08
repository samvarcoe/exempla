import { strict as assert } from 'node:assert';
import { add, multiply } from '../src/subject.ts';

describe('Subject', () => {
    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    // Detects multiply's mutant only on mocha:parallel, the variant matrix's last. Elsewhere a multiplier of one reads the same divided.
    it('multiplies', () => {
        if (process.env.VARIANT_MODE === 'parallel') {
            assert.equal(multiply(2, 3), 6);
        }
        else {
            assert.equal(multiply(2, 1), 2);
        }
    });

    it('fails on the last runner variant', () => {
        assert.notEqual(process.env.VARIANT_MODE, 'parallel');
    });
});
