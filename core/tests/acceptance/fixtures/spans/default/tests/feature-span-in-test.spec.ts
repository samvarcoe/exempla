import { feature } from '#exempla';

feature('feature-span-in-test', ({ rule, span: featureSpan }) => {
    rule('A rule', ({ scenario }) => {
        scenario('A scenario', ({ given }) => {
            given.met();
            featureSpan('Warm the catalogue cache', () => undefined);
        });
    });
});
