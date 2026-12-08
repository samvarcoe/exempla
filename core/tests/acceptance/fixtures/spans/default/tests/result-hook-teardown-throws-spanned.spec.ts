import { feature } from '#exempla';
import { afterAll } from '../../../../../../../adapters/harness/src/hooks.ts';

const work = async (): Promise<void> => {
    throw new Error('result-hook-teardown-throws-breadcrumb');
};

feature('result-hook-teardown-throws-spanned', ({ scenario, span }) => {
    afterAll(async () => {
        await span('Wrapped work', () => work());
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
