import { describe } from 'vitest';

describe('Refusing suite', () => {
    throw new Error('the suite refuses to register');
});
