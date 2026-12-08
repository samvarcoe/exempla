import { feature } from '#exempla';

feature('span-throws-sync', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Check out', (): void => {
            throw new Error('span-throws-sync-breadcrumb');
        });
    });
});
