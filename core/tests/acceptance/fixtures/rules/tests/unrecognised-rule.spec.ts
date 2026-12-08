import { feature } from '#exempla';

feature('unrecognised-rule', ({ rule }) => {
    rule('Non-existent rule', ({ scenario }) => {
        scenario('Valid scenario', async () => {});
    });
});
