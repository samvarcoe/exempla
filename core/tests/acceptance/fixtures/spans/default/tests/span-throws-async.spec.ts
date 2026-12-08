import { feature } from '#exempla';

feature('span-throws-async', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Check out', async (): Promise<void> => {
            throw new Error('span-throws-async-breadcrumb');
        });
    });
});
