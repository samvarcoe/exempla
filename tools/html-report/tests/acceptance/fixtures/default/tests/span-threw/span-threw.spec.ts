import { feature } from '#exempla';

feature('span-threw', ({ scenario }) => {
    scenario('Customer pays with a declined card', async ({ given, span }) => {
        given.met();
        span('Charge the card', () => {
            throw new Error('the card was declined');
        });
    });
});
