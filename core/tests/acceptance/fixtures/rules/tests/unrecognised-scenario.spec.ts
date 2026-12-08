import { feature } from '#exempla';

feature('unrecognised-scenario', ({ rule }) => {
    rule('A business rule', ({ scenario }) => {
        scenario('Non-existent scenario', async () => {});
    });
});
