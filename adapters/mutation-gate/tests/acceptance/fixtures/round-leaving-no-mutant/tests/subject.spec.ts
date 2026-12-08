import { strict as assert } from 'node:assert';
import { add, subtract } from '../src/subject.ts';

describe('Subject', () => {
    it('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    it('subtracts', () => {
        assert.equal(subtract(5, 3), 2);
    });
});
