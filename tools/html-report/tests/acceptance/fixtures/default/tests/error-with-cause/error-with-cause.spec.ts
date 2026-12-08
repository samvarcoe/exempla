import { feature } from '#exempla';

feature('error-with-cause', ({ scenario }) => {
    scenario('Failing with a wrapped error', async ({ given }) => {
        given.met();
        const cause = new TypeError('error-cause-breadcrumb');
        throw Object.assign(new Error('error-wrapping-breadcrumb', { cause }), { code: 'E_DECLINED', status: 402 });
    });
});
