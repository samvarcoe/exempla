import { feature } from '#exempla';
import type { RuleHelpers } from '#exempla';

feature('late-scenario-from-rule', ({ rule }) => {
    let firstRuleScenario: RuleHelpers['scenario'] | undefined;

    rule('First rule', ({ scenario }) => {
        firstRuleScenario = scenario;

        scenario('First rule\'s own', async ({ given }) => {
            given.met();
        });
    });

    rule('Second rule', () => {
        firstRuleScenario!('First rule\'s late', async () => undefined);
    });
});
