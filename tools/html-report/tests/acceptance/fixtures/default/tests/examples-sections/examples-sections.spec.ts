import { feature } from '#exempla';

feature('examples-sections', ({ scenario }) => {
    scenario.each({
        name: 'Order is charged in its currency',
        examples: [
            { name: 'euro', fails: false },
            { name: 'cent', fails: true },
            { name: 'sterling', fails: false },
            { name: 'penny', fails: false },
        ],
        test: async ({ given, example }) => {
            given.met();

            if (example.fails) {
                throw new Error('the charge is rounded');
            }
        },
    });
});
