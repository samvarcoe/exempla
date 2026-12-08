import { strict as assert } from 'node:assert';
import { add, double } from '../src/subject.ts';

describe('Subject', () => {
    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    // Covers double without detecting its mutant: zero reads the same halved.
    it('doubles zero', () => {
        assert.equal(double(0), 0);
    });
});
