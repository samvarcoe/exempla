import * as assert from 'node:assert/strict';
import { expectTypeOf } from 'expect-type';
import { feature } from '#exempla';

feature('example', ({ scenario }) => {
    scenario.each({
        name: 'Scenario using native arguments',
        examples: [{ name: 'the example' }],
        test: async function ({ given, span, example }, ...after) {
            expectTypeOf(this).toEqualTypeOf<Mocha.Context>();
            given.met();

            const test = span('the example', () => this.test);

            assert.equal(example.name, 'the example', 'The example\'s row did not arrive as `example`');
            assert.equal(test?.title, 'the example', 'The context bound to `this` is not the running test\'s');
            assert.deepEqual(after, [], 'A parameter follows Exempla\'s helpers');
        },
    });
});
