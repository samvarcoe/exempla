import { feature } from '#exempla';

feature('examples-declared-unmet', ({ scenario }) => {
    scenario.each({
        name: 'Precondition declared unmet in some examples',
        examples: [
            { name: 'passing example a', available: true },
            { name: 'declaring example', available: false },
            { name: 'passing example b', available: true },
        ],
        test: async ({ given, example }) => {
            if (!example.available) {
                given.unmet('templated-declared-unmet-reason');
            }
            given.met();
        },
    });
});
