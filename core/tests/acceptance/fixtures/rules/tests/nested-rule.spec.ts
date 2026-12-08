import { feature } from '#exempla';

// A rule callback is not handed `rule`, so nesting is reachable only by closing over the feature's.
feature('nested-rule', ({ rule }) => {
    rule('Outer rule', () => {
        rule('Inner rule', ({ scenario }) => {
            scenario('A scenario', async ({ given }) => {
                given.met();
            });
        });
    });
});
