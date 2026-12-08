import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';

const OTHER_TESTS = {
    reporter: ['**/harness/tests/**', '**/driver/tests/**', '**/runner-variants/tests/**', '**/mutation-gate/tests/**'],
    harness: ['**/reporter/tests/**', '**/driver/tests/**', '**/runner-variants/tests/**', '**/mutation-gate/tests/**'],
    driver: ['**/reporter/tests/**', '**/harness/tests/**', '**/runner-variants/tests/**', '**/mutation-gate/tests/**'],
    'runner-variants': ['**/reporter/tests/**', '**/harness/tests/**', '**/driver/tests/**', '**/mutation-gate/tests/**'],
    'mutation-gate': ['**/reporter/tests/**', '**/harness/tests/**', '**/driver/tests/**', '**/runner-variants/tests/**'],
};

const LATER_SUB_MODULES = {
    reporter: ['**/harness/**', '**/driver/**', '**/runner-variants/**', '**/mutation-gate/**'],
    harness: ['**/driver/**', '**/runner-variants/**', '**/mutation-gate/**'],
    driver: ['**/runner-variants/**', '**/mutation-gate/**'],
    'runner-variants': ['**/mutation-gate/**'],
    'mutation-gate': [],
};

const restricted = (group, message) => ({ 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] });

const adaptersBoundaries = () => [
    {
        files: ['core/**', 'tests/**', 'utils/**'],
        rules: restricted(['**/adapters/*/tests/**'], 'A sub-module\'s tests/ belong to its own suite.'),
    },
    ...Object.keys(OTHER_TESTS).flatMap((subModule) => [
        {
            files: [`adapters/${subModule}/tests/**`],
            rules: restricted(OTHER_TESTS[subModule], 'A sub-module\'s tests/ belong to its own suite.'),
        },
        {
            files: [`adapters/${subModule}/src/**`],
            rules: restricted([...LATER_SUB_MODULES[subModule], ...OTHER_TESTS[subModule]], 'The adapters sub-modules depend on each other in one order, reporter then harness then driver then runner variants then the mutation gate, and a sub-module\'s tests/ belong to its own suite.'),
        },
    ]),
];

export default tseslint.config(
    eslint.configs.recommended,
    ...tseslint.configs.recommended,
    stylistic.configs['disable-legacy'],
    stylistic.configs.recommended,
    { ignores: ['dist', 'output', '.tmp', '.stryker-tmp', 'examples', 'spike'] },
    {
        files: ['**/*.cjs'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: {
                module: 'writable',
                require: 'readonly',
                __dirname: 'readonly',
                process: 'readonly',
            },
        },
        // CommonJS requires by definition.
        rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    {
        // A portable fixture reaches the per-test context through `arguments`. Vitest hands the context whole as
        // the first parameter, and Playwright refuses a first parameter that is not destructured.
        files: ['core/tests/acceptance/fixtures/**', 'tools/*/tests/acceptance/fixtures/**'],
        rules: { 'prefer-rest-params': 'off' },
    },
    ...adaptersBoundaries(),
    {
        files: ['tools/*/src/**'],
        rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '/core/(?!src/index\\.ts$)', message: 'A tool reads core through its public root, core/src/index.ts, as a consumer does.' }] }] },
    },
    {
        plugins: {
            '@stylistic': stylistic,
        },
        rules: {
            '@stylistic/indent': ['error', 4],
            '@stylistic/semi': ['error', 'always'],
            '@stylistic/eol-last': ['error', 'always'],
            '@stylistic/quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: 'always' }],
            '@stylistic/arrow-parens': ['error', 'always'],
            '@stylistic/comma-dangle': ['error', 'always-multiline'],
            '@stylistic/padding-line-between-statements': ['error', { blankLine: 'always', prev: '*', next: 'block-like' }],
            '@stylistic/quote-props': ['error', 'as-needed'],
            '@stylistic/member-delimiter-style': ['error', {
                multiline: {
                    delimiter: 'semi',
                    requireLast: true,
                },
                singleline: {
                    delimiter: 'semi',
                    requireLast: false,
                },
            }],
        },
    },
);
