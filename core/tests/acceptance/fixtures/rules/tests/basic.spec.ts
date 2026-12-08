import { expect } from 'chai';
import { feature } from '#exempla';

feature('basic', ({ rule }) => {
    rule('A business rule', ({ scenario }) => {
        scenario('Scenario in rule', async ({ given }) => {
            given.met();

            expect(true).to.equal(false);
        });
    });
});
