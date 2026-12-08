import * as assert from 'node:assert/strict';
import { expectTypeOf } from 'expect-type';
import { feature } from '#exempla';

feature('scenario', ({ scenario }) => {
    scenario('Scenario using native arguments', async function ({ given, span }, ...after) {
        expectTypeOf(this).toEqualTypeOf<Mocha.Context>();
        given.met();

        const test = span('the scenario', () => this.test);

        assert.equal(test?.title, 'Scenario using native arguments', 'The context bound to `this` is not the running test\'s');
        assert.deepEqual(after, [], 'A parameter follows Exempla\'s helpers');
    });
});
