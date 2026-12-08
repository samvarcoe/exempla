import { strict as assert } from 'node:assert';
import { add } from '../src/subject.ts';

describe('Subject', () => {
    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });
});
