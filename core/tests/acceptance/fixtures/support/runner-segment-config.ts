import type { Configuration } from '#exempla';
import config from './config.ts';

export default {
    ...config,
    specification: {
        ...config.specification,
        tests: `tests/${process.env.VARIANT_RUNNER}/**/*.spec.ts`,
    },
} satisfies Configuration;
