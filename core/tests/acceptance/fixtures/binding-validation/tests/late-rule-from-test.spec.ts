import { feature } from '#exempla';

feature('late-rule-from-test', ({ scenario, rule }) => {
    scenario('Registering', async ({ given }) => {
        given.met();
        rule('Late rule', () => undefined);
    });
});
