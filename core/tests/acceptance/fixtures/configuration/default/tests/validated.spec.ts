import { feature } from '#exempla';

feature('validated', ({ scenario }) => {
    scenario('Tagged scenario', async ({ given }) => {
        given.met();
    });

    scenario('Untagged scenario', async ({ given }) => {
        given.met();
    });
});
