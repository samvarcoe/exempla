import { expect } from 'chai';
import { feature } from '#exempla';

feature('failing-example', ({ scenario }) => {
    scenario.each({
        name: 'A scenario with a failing example',
        examples: [
            { name: 'passing example', passes: true },
            { name: 'failing example', passes: false },
            { name: 'another passing example', passes: true },
        ],
        test: async ({ given, example }) => {
            given.met();

            expect(example.passes, 'Deliberate failure for the failing example').to.equal(true);
        },
    });
});
