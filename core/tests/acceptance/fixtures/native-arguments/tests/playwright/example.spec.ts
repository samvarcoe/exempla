import { expect } from '@playwright/test';
import type { PlaywrightWorkerOptions, TestInfo } from '@playwright/test';
import { expectTypeOf } from 'expect-type';
import { feature } from '#exempla';

feature('example', ({ scenario }) => {
    scenario.each({
        name: 'Scenario using native arguments',
        examples: [{ name: 'the example' }],
        test: async ({ given, span, example, browserName }, testInfo, ...after) => {
            expectTypeOf(browserName).toEqualTypeOf<PlaywrightWorkerOptions['browserName']>();
            expectTypeOf(testInfo).toEqualTypeOf<TestInfo>();
            given.met();

            const test = span('the example', () => testInfo);

            expect(example.name, 'The example\'s row did not arrive as `example`').toBe('the example');
            expect(browserName, 'The fixture asked for by name was not prepared').toBe('chromium');
            expect(test.title, 'The test info in the second parameter is not the running test\'s').toBe('the example');
            expect(after, 'A parameter follows the test info').toEqual([]);
        },
    });
});
