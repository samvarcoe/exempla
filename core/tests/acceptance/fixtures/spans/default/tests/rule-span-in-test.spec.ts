import { feature } from '#exempla';

feature('rule-span-in-test', ({ rule }) => {
    rule('A rule', ({ scenario, span: ruleSpan }) => {
        scenario('A scenario', ({ given }) => {
            given.met();
            ruleSpan('Register a saved card', () => undefined);
        });
    });
});
