import { expect } from 'chai';
import { feature } from '#exempla';

feature('examples-mixed', ({ scenario }) => {
    scenario.each({
        name: 'Precondition only met in some examples',
        examples: [
            { name: 'passing example a', shouldFail: false },
            { name: 'failing example', shouldFail: true },
            { name: 'passing example b', shouldFail: false },
        ],
        test: async ({ given, example }) => {
            if (example.shouldFail) {
                throw new Error('templated-precondition-failure');
            }
            given.met();

            expect(example.name).to.contain('passing');
        },
    });
});
