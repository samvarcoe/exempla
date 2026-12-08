import base from '../../../../../../../core/tests/acceptance/fixtures/support/config.ts';

export default {
    ...base,
    metadata: { environment: 'staging', build: { number: 412, branch: 'main' } },
};
