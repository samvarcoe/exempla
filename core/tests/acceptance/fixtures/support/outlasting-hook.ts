// The test function waits on a latch only the hook releases, so it outlasts any timeout. The hook's final
// event-loop turn lets the test-function-ended event land before the hook returns.
export const outlastingHook = (): { waitForHook: () => Promise<void>; afterEach: () => Promise<void> } => {
    let release!: () => void;
    let returned!: () => void;
    const released = new Promise<void>((resolve) => {
        release = resolve;
    });
    const waitReturned = new Promise<void>((resolve) => {
        returned = resolve;
    });

    return {
        waitForHook: async () => {
            await released;
            returned();
        },
        afterEach: async () => {
            release();
            await waitReturned;
            await new Promise((resolve) => setImmediate(resolve));
        },
    };
};
