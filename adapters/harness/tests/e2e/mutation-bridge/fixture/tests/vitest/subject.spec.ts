import { strict as assert } from 'node:assert';
import { describe, it } from 'vitest';
import { GREETING, add, countTo } from '../../src/subject.ts';

describe('Subject', () => {
    it('greets', () => {
        assert.equal(GREETING, 'hello');
    });

    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    it('counts', () => {
        assert.equal(countTo(5), 5);
    });
});
