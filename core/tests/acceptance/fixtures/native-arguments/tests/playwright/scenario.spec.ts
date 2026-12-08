import { expect } from '@playwright/test';
import type { PlaywrightWorkerOptions, TestInfo } from '@playwright/test';
import { expectTypeOf } from 'expect-type';
import { feature } from '#exempla';

feature('scenario', ({ scenario }) => {
    scenario('Scenario using native arguments', async ({ given, span, browserName }, testInfo, ...after) => {
        expectTypeOf(browserName).toEqualTypeOf<PlaywrightWorkerOptions['browserName']>();
        expectTypeOf(testInfo).toEqualTypeOf<TestInfo>();
        given.met();

        const test = span('the scenario', () => testInfo);

        expect(browserName, 'The fixture asked for by name was not prepared').toBe('chromium');
        expect(test.title, 'The test info in the second parameter is not the running test\'s').toBe('Scenario using native arguments');
        expect(after, 'A parameter follows the test info').toEqual([]);
    });
});
