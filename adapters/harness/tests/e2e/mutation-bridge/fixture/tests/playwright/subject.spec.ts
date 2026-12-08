import { strict as assert } from 'node:assert';
import { test } from '@playwright/test';
import { GREETING, add, countTo } from '../../src/subject.ts';

test.describe('Subject', () => {
    test('greets', () => {
        assert.equal(GREETING, 'hello');
    });

    test('adds', () => {
        assert.equal(add(2, 3), 5);
    });

    test('counts', () => {
        assert.equal(countTo(5), 5);
    });
});
