import { feature } from '#exempla';

feature('shared-label', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Add an item', () => undefined);
        span('Add an item', () => undefined);
    });
});
