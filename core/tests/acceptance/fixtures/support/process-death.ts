// From a worker thread SIGKILL lands a moment late, so block the thread until it does. Otherwise the
// function returns, and its conclusion reaches the record first.
export const dieNow = (): never => {
    process.kill(process.pid, 'SIGKILL');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
    throw new Error('unreachable: the process was killed');
};
