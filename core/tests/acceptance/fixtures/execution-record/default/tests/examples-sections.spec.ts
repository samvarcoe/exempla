import { feature } from '#exempla';

feature('examples-sections', ({ scenario }) => {
    scenario.each({
        name: 'Reset link is refused',
        examples: [
            { name: 'expired' },
            { name: 'long expired' },
            { name: 'used once' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
