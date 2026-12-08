import { feature } from '#exempla';

feature('setup-error-with-cause', ({ scenario }) => {
    scenario('Failing setup with a wrapped error', async () => {
        const cause = new TypeError('setup-cause-breadcrumb');
        throw Object.assign(new Error('setup-wrapping-error-breadcrumb', { cause }), { code: 'E_SETUP', status: 503 });
    });
});
