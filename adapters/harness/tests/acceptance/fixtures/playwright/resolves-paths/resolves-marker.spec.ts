import * as path from 'node:path';
import { test } from '@playwright/test';

test.describe('Resolves marker', () => {
    test(`resolved: ${path.resolve('marker.txt')}`, () => {
    });
});
