import { feature } from '#exempla';

feature('described-elements', ({ rule }) => {
    rule('Saved cards are offered first', ({ scenario }) => {
        scenario('Customer pays with a saved card', async ({ given }) => {
            given.met();
        });

        scenario.each({
            name: 'Customer pays in a currency',
            examples: [{ name: 'euro' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
