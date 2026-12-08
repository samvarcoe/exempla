import base from '../../../../../../../core/tests/acceptance/fixtures/support/config.ts';

export default {
    ...base,
    metadata: { note: `"'><img src=x onerror="window.injected='metadata'"><b>metadata</b>` },
};
