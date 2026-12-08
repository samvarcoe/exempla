import { strict as assert } from 'node:assert';
import { add } from '../src/subject.ts';

describe('Subject', () => {
    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    // Covers add without detecting its mutant: adding zero reads the same subtracted.
    it('adds zero', () => {
        assert.equal(add(2, 0), 2);
    });
});
