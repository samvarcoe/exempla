import { feature } from '#exempla';

feature('rule-missing-scenario', ({ rule }) => {
    rule('A business rule', ({ scenario }) => {
        scenario('Missing Scenario In Rule', async () => {});
    });
});
