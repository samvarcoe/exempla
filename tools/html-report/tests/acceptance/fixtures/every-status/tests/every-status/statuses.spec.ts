import { feature } from '#exempla';
import { attemptOf } from '../../../../../../../../core/tests/acceptance/fixtures/support/test-context.ts';

feature('statuses', ({ scenario, rule }) => {
    scenario('Passing claim', async ({ given }) => {
        given.met();
    });

    scenario('Failing claim', async ({ given }) => {
        given.met();
        throw new Error('every attempt fails');
    });

    scenario('Blocked claim', async () => {
        throw new Error('setup throws before the precondition is met');
    });

    scenario('Skipped claim', async ({ given }) => {
        given.unmet('the claim does not apply here');
    });

    scenario('Timing out claim', async ({ given }) => {
        given.met();
        await new Promise(() => undefined);
    });

    scenario('Failing then passing claim', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();

        if (attempt === 1) {
            throw new Error('first attempt fails');
        }
    });

    scenario.each({
        name: 'Parameterised claim',
        examples: [
            { name: 'passing example', fails: false },
            { name: 'failing example', fails: true },
        ],
        test: async ({ given, example }) => {
            given.met();

            if (example.fails) {
                throw new Error('every attempt fails');
            }
        },
    });

    rule('A rule', ({ scenario }) => {
        scenario('Passing claim in a rule', async ({ given }) => {
            given.met();
        });

        scenario('Blocked claim in a rule', async () => {
            throw new Error('setup throws before the precondition is met');
        });
    });
});
