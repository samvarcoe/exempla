import { expect } from 'chai';
import { feature } from '#exempla';

feature('multi-file-a', ({ scenario }) => {
    scenario('The acceptance test passes', async ({ given }) => {
        given.met();

        expect(true).to.equal(true);
    });

    scenario('The acceptance test fails', async ({ given }) => {
        given.met();

        expect(true).to.equal(false);
    });
});
