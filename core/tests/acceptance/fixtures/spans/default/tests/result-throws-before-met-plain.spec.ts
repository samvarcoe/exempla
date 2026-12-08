import { feature } from '#exempla';

const work = async (): Promise<void> => {
    throw new Error('result-throws-before-met-breadcrumb');
};

feature('result-throws-before-met-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        await work();
        given.met();
    });
});
