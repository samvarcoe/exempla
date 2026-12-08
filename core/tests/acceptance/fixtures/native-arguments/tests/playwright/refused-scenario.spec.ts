import { feature } from '#exempla';

feature('refused-scenario', ({ scenario }) => {
    scenario('Scenario asking for native arguments without destructuring them', async (first, testInfo) => {
        first.given.met();
        testInfo.annotations.push({ type: 'unreachable' });
    });
});
