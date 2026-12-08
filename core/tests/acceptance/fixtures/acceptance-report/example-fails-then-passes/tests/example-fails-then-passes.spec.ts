import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('example-fails-then-passes', ({ scenario }) => {
    scenario.each({
        name: 'Failing then passing parameterised scenario',
        examples: [{ name: 'Failing then passing example' }],
        test: async function (this: unknown, { given }) {
            given.met();

            if (attemptOf(this, arguments) === 1) {
                throw new Error('first attempt fails');
            }
        },
    });
});
