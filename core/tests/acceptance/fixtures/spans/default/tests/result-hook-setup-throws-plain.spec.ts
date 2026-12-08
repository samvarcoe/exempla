import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

const work = async (): Promise<void> => {
    throw new Error('result-hook-setup-throws-breadcrumb');
};

feature('result-hook-setup-throws-plain', ({ scenario }) => {
    beforeAll(async () => {
        await work();
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
