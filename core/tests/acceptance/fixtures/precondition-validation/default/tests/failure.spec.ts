import { feature } from '#exempla';

const restorePreconditionState = async (): Promise<never> => {
    throw new Error('precondition-error-breadcrumb');
};

feature('failure', ({ scenario }) => {
    scenario('Precondition throws an Error', async ({ given }) => {
        await restorePreconditionState();
        given.met();
    });
});
