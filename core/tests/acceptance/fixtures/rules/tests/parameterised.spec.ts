import { expect } from 'chai';
import { feature } from '#exempla';

feature('parameterised', ({ rule }) => {
    rule('A business rule', ({ scenario }) => {
        scenario.each({
            name: 'Parameterised scenario in rule',
            examples: [
                { name: 'first example', value: 1 },
                { name: 'second example', value: 2 },
            ],
            test: async ({ given, example }) => {
                given.met();

                expect(example.value).to.be.a('number');
            },
        });
    });
});
