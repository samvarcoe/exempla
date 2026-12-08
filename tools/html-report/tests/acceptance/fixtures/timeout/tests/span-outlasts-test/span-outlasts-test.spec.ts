import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('span-outlasts-test', ({ scenario }) => {
    scenario('Customer pays while the card issuer hangs', async ({ given, span }) => {
        given.met();
        reportingClock.tick(10);
        await span('Charge the card', () => {
            reportingClock.tick(5);

            return new Promise(() => undefined);
        });
    });
});
