import sinon from 'sinon';
import { logger } from '#exempla';

// The runner's error stream becomes the message `runTests` rejects with when the run does not conclude.
// The console mirror would bury the cause under the fixtures' log events.
logger.setConsoleLevel('silent');

// Fake only Date: every runner schedules on real timers. A process can load this file more than once.
// So the clock installs on the first load, and the fixtures reach it through the global object.
if (process.env.REPORTING_CLOCK_START && !(globalThis as { reportingClock?: sinon.SinonFakeTimers }).reportingClock) {
    const clock = sinon.useFakeTimers({ toFake: ['Date'], now: Number(process.env.REPORTING_CLOCK_START) });
    (globalThis as { reportingClock?: sinon.SinonFakeTimers }).reportingClock = clock;
}
