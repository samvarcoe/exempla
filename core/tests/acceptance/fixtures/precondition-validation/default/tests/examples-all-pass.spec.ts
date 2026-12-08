import { expect } from 'chai';
import { feature } from '#exempla';

feature('examples-all-pass', ({ scenario }) => {
    scenario.each({
        name: 'Precondition met in every example',
        examples: [
            { name: 'first example', token: 'token-first' },
            { name: 'second example', token: 'token-second' },
            { name: 'third example', token: 'token-third' },
        ],
        test: async ({ given, example }) => {
            const fixture = { token: example.token };
            expect(fixture.token).to.equal(example.token);
            given.met();

            expect(fixture.token.startsWith('token-')).to.equal(true);
        },
    });
});
