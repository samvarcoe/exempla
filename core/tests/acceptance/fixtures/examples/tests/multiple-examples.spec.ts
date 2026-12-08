import { expect } from 'chai';
import { feature } from '#exempla';

feature('multiple-examples', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'adds numbers', a: 1, b: 2, expected: 3 },
            { name: 'subtracts numbers', a: 5, b: 3, expected: 2 },
        ],
        test: async ({ given, example }) => {
            given.met();

            if (example.name === 'adds numbers') {
                expect(example.a + example.b).to.equal(example.expected);
            }
            else {
                expect(example.a - example.b).to.equal(example.expected);
            }
        },
    });
});
