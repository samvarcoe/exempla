import { expect } from 'chai';
import { feature } from '#exempla';

feature('passing', ({ scenario }) => {
    scenario('The acceptance test passes', async ({ given }) => {
        given.met();

        expect(true).to.equal(true);
    });
});
