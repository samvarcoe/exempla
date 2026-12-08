import { feature } from '#exempla';

const loadPreconditionState = async (): Promise<{ ready: boolean }> => {
    return { ready: false };
};

feature('failure-non-error', ({ scenario }) => {
    scenario('Precondition throws a non-Error value', async ({ given }) => {
        const state = await loadPreconditionState();

        if (!state.ready) {
            throw 'precondition-non-error-breadcrumb';
        }
        given.met();
    });
});
