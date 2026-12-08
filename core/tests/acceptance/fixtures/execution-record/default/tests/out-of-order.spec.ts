import { feature } from '#exempla';

feature('out-of-order', ({ scenario, rule }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'third example' },
            { name: 'first example' },
            { name: 'fourth example' },
            { name: 'second example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Only scenario of the second rule', async ({ given }) => {
            given.met();
        });
    });

    scenario('Second scenario', async ({ given }) => {
        given.met();
    });

    rule('First rule', ({ scenario }) => {
        scenario('Second rule scenario', async ({ given }) => {
            given.met();
        });

        scenario('First rule scenario', async ({ given }) => {
            given.met();
        });
    });

    scenario('First scenario', async ({ given }) => {
        given.met();
    });
});
