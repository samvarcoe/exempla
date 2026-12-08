// A framework holds a copy of each failure rather than the Error itself, so one is rebuilt for core to throw.
export const heldFailure = (name: string, message: string, stack: string): Error => Object.assign(new Error(message), { name, stack });
