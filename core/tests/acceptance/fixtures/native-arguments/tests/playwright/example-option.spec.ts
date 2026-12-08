import { expect } from '@playwright/test';
import { feature } from '#exempla';

const option = { annotation: { type: 'option', description: 'as given' } };

feature('example-option', ({ scenario }) => {
    scenario.each({
        name: 'Scenario registered with a native option',
        examples: [{ name: 'the example' }],
        options: option,
        test: async ({ given }, testInfo) => {
            given.met();

            expect(testInfo.annotations, 'Playwright does not hold the annotation the scenario was registered with').toContainEqual(expect.objectContaining(option.annotation));
        },
    });
});
