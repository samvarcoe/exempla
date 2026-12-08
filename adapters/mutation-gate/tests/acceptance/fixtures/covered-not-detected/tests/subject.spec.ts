import { strict as assert } from 'node:assert';
import { double } from '../src/subject.ts';

describe('Subject', () => {
    // Covers double without detecting its mutant: zero reads the same halved.
    it('doubles zero', () => {
        assert.equal(double(0), 0);
    });
});
