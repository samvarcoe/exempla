import { feature } from '#exempla';

const work = (): void => {
    throw new Error('result-unawaited-throw-breadcrumb');
};

feature('result-unawaited-throw-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
        work();
    });
});
