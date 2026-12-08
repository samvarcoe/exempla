import { feature } from '#exempla';

const work = async (): Promise<void> => {
    throw new Error('result-throws-after-met-breadcrumb');
};

feature('result-throws-after-met-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
        await work();
    });
});
