import { feature } from '#exempla';

feature('feature-span-child', ({ scenario, span: featureSpan }) => {
    scenario('A scenario', ({ given }) => {
        given.met();
        featureSpan('Warm the catalogue cache', ({ span }) => {
            span('Load the prices', () => undefined);
        });
    });
});
