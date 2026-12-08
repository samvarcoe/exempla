import { feature } from '#exempla';

feature('example-span', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: ({ given, span }) => {
            given.met();
            span('Check out', () => undefined);
        },
    });
});
