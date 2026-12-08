import { expect } from '@playwright/test';
import { feature } from '#exempla';

const option = { annotation: { type: 'option', description: 'as given' } };

feature('scenario-option', ({ scenario }) => {
    scenario('Scenario registered with a native option', option, async ({ given }, testInfo) => {
        given.met();

        expect(testInfo.annotations, 'Playwright does not hold the annotation the scenario was registered with').toContainEqual(expect.objectContaining(option.annotation));
    });
});
