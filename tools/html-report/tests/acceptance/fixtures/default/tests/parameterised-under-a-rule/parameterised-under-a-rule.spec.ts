import { feature } from '#exempla';

feature('parameterised-under-a-rule', ({ rule }) => {
    rule('A rule', ({ scenario }) => {
        scenario('Plain claim', async ({ given }) => {
            given.met();
        });

        scenario.each({
            name: 'Parameterised claim',
            examples: [
                { name: 'first passes', fails: false },
                { name: 'second fails', fails: true },
                { name: 'third passes', fails: false },
            ],
            test: async ({ given, example }) => {
                given.met();

                if (example.fails) {
                    throw new Error('the example does not hold');
                }
            },
        });
    });
});
