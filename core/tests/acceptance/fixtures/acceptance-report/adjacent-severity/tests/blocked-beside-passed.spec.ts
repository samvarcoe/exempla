import { feature } from '#exempla';

feature('blocked-beside-passed', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });

    scenario('Blocked scenario', async () => {
        throw new Error('setup throws before the precondition is met');
    });
});
