import { expect } from 'chai';
import { feature } from '#exempla';

feature('failing', ({ scenario }) => {
    scenario('The acceptance test fails', async ({ given }) => {
        given.met();

        expect(true).to.equal(false);
    });
});
