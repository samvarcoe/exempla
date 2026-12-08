import { feature } from '#exempla';

feature('test-span', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Check out', () => undefined);
    });
});
