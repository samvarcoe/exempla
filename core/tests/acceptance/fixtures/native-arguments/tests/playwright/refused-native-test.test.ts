import { test } from '@playwright/test';

test('Native test asking for native arguments without destructuring them', async (first, testInfo) => {
    testInfo.annotations.push({ type: String(first) });
});
