import { feature } from '#exempla';

feature('unmet-in-span', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        span('Check the stock', () => given.unmet('unmet-in-span-reason'));
    });
});
