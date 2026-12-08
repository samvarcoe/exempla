import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

import { parse } from '@cucumber/tag-expressions';

import { serialise } from '../../utils/serialiser/src/index.ts';

import { DECLARATION_SHAPE, fileAt, filesDeclared, pathBelowRoot, shapeOf } from './declarations.ts';
import { readRequirementsSet } from './requirements-set.ts';
import { openExecutionRecord } from './stream.ts';
import { DEFAULT_TAG_EXPRESSION, stampRun } from './run.ts';

/** The configuration file's default export. Omitted fields take their defaults. */
export type Configuration = {
    /**
     * A Cucumber tag expression selecting which scenarios run. A scenario is
     * matched on its own tags plus its rule's and feature's. Defaults to `''`
     * (run everything).
     *
     * @see https://cucumber.io/docs/cucumber/api/?lang=java#tag-expressions
     */
    tagExpression?: string;
    /**
     * Path to write the run's [JSON Lines](https://jsonlines.org/) execution
     * record to, resolved from `process.cwd()`. The file is truncated when
     * the run opens, and an event is appended as each fact of the run is
     * observed. When unset, no record is written.
     */
    executionRecordFile?: string;
    /**
     * Run context recorded on the execution record's run event, such as the
     * environment, run type or platform. Exempla records it verbatim and never
     * interprets it. Defaults to `{}`.
     *
     * It must be a single JSON-serialisable object. It is validated when the
     * entry point loads, and a value that serialisation would drop or coerce
     * throws rather than vanishing. It is snapshotted, so later changes to the
     * exported object never reach the record.
     */
    metadata?: Record<string, unknown>;
    /**
     * The specification: where its feature files and its test files live.
     * Required. Each declaration is a glob of the shape `<root>/**\/*<suffix>`,
     * with a literal root and a non-empty literal suffix, resolved from
     * `process.cwd()`:
     * `{ requirements: 'requirements/**\/*.feature', tests: 'tests/**\/*.spec.ts' }`.
     */
    specification: {
        /**
         * The requirements set: every feature file of the run. Every matching
         * file is read when the run opens, so a file no test binds is
         * validated too.
         */
        requirements: string;
        /**
         * The test set: every test file that may bind a feature file. Each
         * binds the feature file at its mirrored path: its own path below the
         * test root, below the requirements root instead, with the requirements
         * suffix in place of the test suffix. A test file with no feature file
         * there fails the run as it opens. A file outside the set may still run
         * tests of its own, but binding a feature file from one fails.
         */
        tests: string;
    };
};

const CONFIGURATION_OVERRIDE = 'EXEMPLA_CONFIG';

const CONVENTIONAL_NAMES = ['exempla.config.ts', 'exempla.config.js', 'exempla.config.mjs'];

type ConfigurationFile = { file: string; name: string };

// Check for a file, not an entry. An empty EXEMPLA_CONFIG resolves to the working directory, which exists.
const isFile = (file: string): boolean => fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

// Never fall back to the conventional names from an explicit path: that would hide a mistyped path.
const findConfigurationFile = (): ConfigurationFile => {
    const override = process.env[CONFIGURATION_OVERRIDE];

    if (override !== undefined) {
        const file = path.resolve(override);

        if (!isFile(file)) {
            throw new Error(`${CONFIGURATION_OVERRIDE} names no file: "${override}" resolved to ${file}`);
        }

        return { file, name: override };
    }

    for (const name of CONVENTIONAL_NAMES) {
        const file = path.resolve(name);

        if (isFile(file)) {
            return { file, name };
        }
    }

    const listed = `${CONVENTIONAL_NAMES.slice(0, -1).join(', ')} and ${CONVENTIONAL_NAMES.at(-1)}`;
    throw new Error(`No configuration file found: looked for ${listed} in ${process.cwd()}`);
};

// Imported by Node, never through a runner's module pipeline, so a file that loads on one runner loads on all.
const evaluateConfigurationFile = async ({ file, name }: ConfigurationFile): Promise<Configuration> => {
    const module = await import(pathToFileURL(file).href) as { default?: unknown };
    const options = module.default;

    if (typeof options !== 'object' || options === null) {
        throw new Error(`Configuration file must export a configuration object as its default export [${name}]`);
    }

    return options as Configuration;
};

const OPTIONS = ['executionRecordFile', 'metadata', 'specification', 'tagExpression'];

const DECLARATIONS = ['requirements', 'tests'] as const;

const listed = (names: readonly string[]): string => `"${names.slice(0, -1).join('", "')}" and "${names.at(-1)}"`;

const refuseUnknown = (options: object, valid: readonly string[], prefix: string, name: string): void => {
    for (const key of Object.keys(options)) {
        if (!valid.includes(key)) {
            throw new Error(`Configuration option "${prefix}${key}" is not recognised: valid options are ${listed(valid)} [${name}]`);
        }
    }
};

const validateSpecification = (specification: unknown, name: string): void => {
    if (specification === undefined) {
        throw new Error(`Configuration option "specification" is required [${name}]`);
    }

    if (typeof specification !== 'object' || specification === null || Array.isArray(specification)) {
        throw new Error(`Configuration option "specification" must be an object [${name}]`);
    }

    refuseUnknown(specification, DECLARATIONS, 'specification.', name);

    for (const key of DECLARATIONS) {
        const declaration = (specification as Record<string, unknown>)[key];

        if (declaration === undefined) {
            throw new Error(`Configuration option "specification.${key}" is required [${name}]`);
        }

        if (typeof declaration !== 'string') {
            throw new Error(`Configuration option "specification.${key}" must be a string [${name}]`);
        }

        if (shapeOf(declaration) === undefined) {
            throw new Error(`Configuration option "specification.${key}" must take the shape "${DECLARATION_SHAPE}": "${declaration}" [${name}]`);
        }
    }
};

const validateOptions = (options: Configuration, name: string): void => {
    refuseUnknown(options, OPTIONS, '', name);

    if (options.tagExpression !== undefined && typeof options.tagExpression !== 'string') {
        throw new Error(`Configuration option "tagExpression" must be a string [${name}]`);
    }

    if (options.executionRecordFile !== undefined && typeof options.executionRecordFile !== 'string') {
        throw new Error(`Configuration option "executionRecordFile" must be a string [${name}]`);
    }

    // An empty string is a misresolved value (an unset env var, a bad join), not a request for no record.
    if (options.executionRecordFile === '') {
        throw new Error(`Configuration option "executionRecordFile" must not be empty [${name}]`);
    }

    validateSpecification(options.specification, name);

    if (options.metadata !== undefined && (typeof options.metadata !== 'object' || options.metadata === null || Array.isArray(options.metadata))) {
        throw new Error(`Configuration option "metadata" must be an object [${name}]`);
    }
};

const snapshotMetadata = (metadata: Record<string, unknown> | undefined, name: string): Record<string, unknown> => {
    if (metadata === undefined) {
        return {};
    }

    try {
        return serialise(metadata) as Record<string, unknown>;
    }
    catch (error) {
        throw new Error(`Configuration option "metadata" must be JSON-serialisable: ${error instanceof Error ? error.message : String(error)} [${name}]`);
    }
};

const validateTagExpression = (expression: string, name: string): void => {
    try {
        parse(expression);
    }
    catch (error) {
        throw new Error(`${error instanceof Error ? error.message : String(error)} [${name}]`);
    }
};

const refuseOrphans = (testFiles: string[], requirements: string, tests: string): void => {
    const featureFiles = new Set(filesDeclared(requirements));

    const orphans = testFiles
        .map((file) => ({ file, needs: fileAt(pathBelowRoot(file, tests), requirements) }))
        .filter(({ needs }) => !featureFiles.has(needs));

    if (orphans.length !== 0) {
        throw new Error(`Test files need a feature file at their mirrored path: ${orphans.map(({ file, needs }) => `${file} needs ${needs}`).join(', ')}`);
    }
};

// Keep the order: opening the record is the last fallible step, and the stamp is what opens the run.
export const openRun = async (): Promise<void> => {
    const configurationFile = findConfigurationFile();
    const options = await evaluateConfigurationFile(configurationFile);
    const { name } = configurationFile;

    validateOptions(options, name);

    const tagExpression = options.tagExpression ?? DEFAULT_TAG_EXPRESSION;
    validateTagExpression(tagExpression, name);

    const metadata = snapshotMetadata(options.metadata, name);

    const { requirements, tests } = options.specification;

    const testFiles = filesDeclared(tests);

    const snapshot = readRequirementsSet(requirements, name, tagExpression, new Set(testFiles.map((file) => pathBelowRoot(file, tests))));

    if (testFiles.length === 0) {
        throw new Error(`Configuration option "specification.tests" matches no test file: "${tests}" [${name}]`);
    }

    refuseOrphans(testFiles, requirements, tests);

    const executionRecordFile = openExecutionRecord(options.executionRecordFile, { requirements, tests }, tagExpression, metadata, snapshot);

    stampRun({ requirements, tests, tagExpression: options.tagExpression, executionRecordFile });
};
