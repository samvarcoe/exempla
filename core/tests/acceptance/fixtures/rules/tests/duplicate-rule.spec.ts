import { feature } from '#exempla';

feature('duplicate-rule', ({ rule }) => {
    rule('First rule', ({ scenario }) => {
        scenario('First scenario', async ({ given }) => {
            given.met();
        });
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Second scenario', async ({ given }) => {
            given.met();
        });
    });

    rule('First rule', ({ scenario }) => {
        scenario('First scenario', async ({ given }) => {
            given.met();
        });
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Second scenario', async ({ given }) => {
            given.met();
        });
    });
});
