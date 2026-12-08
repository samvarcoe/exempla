import { feature } from '#exempla';

feature('inside-and-outside-rules', ({ scenario, rule }) => {
    scenario('Passing claim outside any rule', async ({ given }) => {
        given.met();
    });

    scenario('Skipped claim outside any rule', async ({ given }) => {
        given.unmet('the claim does not apply here');
    });

    rule('First rule', ({ scenario }) => {
        scenario('First passing claim in a rule', async ({ given }) => {
            given.met();
        });

        scenario('Second passing claim in a rule', async ({ given }) => {
            given.met();
        });
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Failing claim in a rule', async ({ given }) => {
            given.met();
            throw new Error('the claim does not hold');
        });
    });
});
