// Hit only as the module loads: the claim that a load-time hit is attributed to the test in progress.
export const GREETING = 'hello';

export const add = (left: number, right: number): number => left + right;

// One mutant makes this loop endless: the claim that the hit limit ends the run as a timeout.
export const countTo = (limit: number): number => {
    let count = 0;

    while (count < limit) {
        count++;
    }

    return count;
};
