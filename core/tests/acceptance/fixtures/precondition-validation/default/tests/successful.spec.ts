import { expect } from 'chai';
import { feature } from '#exempla';

feature('successful', ({ scenario }) => {
    scenario('Successful precondition', async ({ given }) => {
        const fixture = { id: 42, label: 'precondition-value' };
        expect(fixture.label).to.equal('precondition-value');
        given.met();

        expect(fixture.id).to.equal(42);
    });
});
