import { feature } from '#exempla';

feature('rule-background', ({ rule }) => {
    rule('Saved cards are offered first', ({ scenario }) => {
        scenario('Customer pays with a saved card', async ({ given }) => {
            given.met();
        });
    });
});
