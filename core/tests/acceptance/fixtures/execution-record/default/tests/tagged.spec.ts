import { feature } from '#exempla';

feature('tagged', ({ rule }) => {
    rule('A tagged rule', ({ scenario }) => {
        scenario.each({
            name: 'Tagged scenario',
            examples: [{ name: 'only example' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
