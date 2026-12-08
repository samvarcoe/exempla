import { feature } from '#exempla';

// The fake clock is never ticked, so every span starts at one instant.
// The labels sort in reverse of the order the spans start, so an order read from content fails.
feature('same-instant-spans', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Sign in', () => undefined);
        span('Fill the basket', () => undefined);
        span('Check out', () => undefined);
    });
});
