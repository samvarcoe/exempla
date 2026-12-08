import { feature } from '#exempla';

feature('result-declares-unmet-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.unmet('result-declares-unmet-reason');
    });
});
