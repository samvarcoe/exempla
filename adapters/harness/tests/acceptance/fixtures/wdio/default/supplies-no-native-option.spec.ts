import { nativeOption } from '../../../../../src/hooks.ts';

it('the test reading the native option', () => {
    if (nativeOption !== undefined) {
        throw new Error(`the harness supplied the native option ${JSON.stringify(nativeOption)}`);
    }
});
