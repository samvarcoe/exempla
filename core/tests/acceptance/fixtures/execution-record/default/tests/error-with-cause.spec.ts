import { feature } from '#exempla';

feature('error-with-cause', ({ scenario }) => {
    scenario('Failing with a wrapped error', async ({ given }) => {
        given.met();
        const cause = new TypeError('test-cause-breadcrumb');
        throw Object.assign(new Error('test-wrapping-error-breadcrumb', { cause }), { code: 'E_TEST', status: 503 });
    });
});
