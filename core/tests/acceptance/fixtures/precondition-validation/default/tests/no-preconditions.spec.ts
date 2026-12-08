import { expect } from 'chai';
import { feature } from '#exempla';

feature('no-preconditions', ({ scenario }) => {
    scenario('No preconditions', async ({ given }) => {
        given.met();

        expect(2 + 2).to.equal(4);
    });
});
