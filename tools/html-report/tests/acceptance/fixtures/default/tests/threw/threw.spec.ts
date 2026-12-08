import { feature } from '#exempla';

feature('threw', ({ scenario }) => {
    scenario('Claim that throws after its precondition is met', async ({ given }) => {
        given.met();
        throw new Error('the order is not paid');
    });

    scenario('Claim that throws before its precondition is met', async () => {
        throw new Error('the payment stub is unreachable');
    });
});
