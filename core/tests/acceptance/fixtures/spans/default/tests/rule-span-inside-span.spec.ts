import { feature } from '#exempla';

feature('rule-span-inside-span', ({ rule }) => {
    rule('A rule', ({ scenario, span: ruleSpan }) => {
        scenario('A scenario', ({ given, span }) => {
            given.met();
            span('Check out', () => {
                ruleSpan('Register a saved card', () => undefined);
            });
        });
    });
});
