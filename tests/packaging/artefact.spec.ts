import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect } from 'chai';
import { RUNNERS, ensureInstalled, exampleDirectory, install, installDirectory, manifest, run } from './install.ts';

let files: string[];

before(function () {
    this.timeout(300_000);
    files = manifest();
});

describe('Packaging', () => {
    describe('The published file manifest', () => {
        const isPackaged = (target: string) => files.some((f) => f.startsWith(target));

        it('ships the runtime, type declarations, and sources', () => {
            expect(isPackaged('dist/core/src/index.js'), 'runtime entry point').to.equal(true);
            expect(isPackaged('dist/core/src/index.d.ts'), 'type declarations').to.equal(true);
            expect(isPackaged('dist/core/src/entry-points/mocha.js'), 'the mocha entry point').to.equal(true);
            expect(isPackaged('dist/core/src/entry-points/vitest.js'), 'the vitest entry point').to.equal(true);
            expect(isPackaged('dist/core/src/entry-points/playwright.js'), 'the playwright entry point').to.equal(true);
            expect(isPackaged('dist/core/src/entry-points/wdio.js'), 'the wdio entry point').to.equal(true);
            expect(isPackaged('dist/utils/gherkin/src/index.js'), 'the compiled Gherkin parser').to.equal(true);
            expect(isPackaged('dist/utils/logger/src/index.js'), 'the compiled logger').to.equal(true);
            expect(isPackaged('dist/utils/serialiser/src/index.js'), 'the compiled serialiser').to.equal(true);
            expect(isPackaged('dist/adapters/driver/src/process-driver.js'), 'the binding the entry point binds the driver into').to.equal(true);
            expect(isPackaged('dist/adapters/driver/src/mocha/driver.js'), 'the mocha driver the entry point binds').to.equal(true);
            expect(isPackaged('dist/adapters/driver/src/vitest/driver.js'), 'the vitest driver the entry point binds').to.equal(true);
            expect(isPackaged('dist/adapters/driver/src/playwright/driver.js'), 'the playwright driver the entry point binds').to.equal(true);
            expect(isPackaged('dist/adapters/driver/src/wdio/driver.js'), 'the wdio driver the entry point binds').to.equal(true);
            expect(isPackaged('dist/tools/html-report/src/index.js'), 'the HTML report entry point').to.equal(true);
            expect(isPackaged('dist/tools/html-report/src/index.d.ts'), 'the HTML report type declarations').to.equal(true);
            expect(isPackaged('core/src/'), 'core sources for Go to Definition').to.equal(true);
            expect(isPackaged('utils/gherkin/src/'), 'Gherkin parser sources for Go to Definition').to.equal(true);
            expect(isPackaged('utils/logger/src/'), 'logger sources for Go to Definition').to.equal(true);
            expect(isPackaged('utils/serialiser/src/'), 'serialiser sources for Go to Definition').to.equal(true);
            expect(isPackaged('adapters/driver/src/'), 'driver sources for Go to Definition').to.equal(true);
            expect(isPackaged('tools/html-report/src/'), 'HTML report sources for Go to Definition').to.equal(true);
        });

        it('excludes test code and repository-only files', () => {
            expect(isPackaged('dist/tests'), 'compiled repository suites').to.equal(false);
            expect(isPackaged('dist/core/tests'), 'compiled acceptance tests').to.equal(false);
            expect(isPackaged('dist/utils/gherkin/tests'), 'compiled Gherkin parser tests').to.equal(false);
            expect(isPackaged('dist/utils/logger/tests'), 'compiled logger tests').to.equal(false);
            expect(isPackaged('dist/utils/serialiser/tests'), 'compiled serialiser tests').to.equal(false);
            expect(isPackaged('tests/'), 'repository suite sources').to.equal(false);
            expect(isPackaged('core/tests/'), 'test sources').to.equal(false);
            expect(isPackaged('core/requirements/'), 'feature files').to.equal(false);
            expect(isPackaged('core/design/'), 'design docs').to.equal(false);
            expect(isPackaged('docs/'), 'user docs').to.equal(false);
            expect(isPackaged('dist/tools/html-report/tests'), 'compiled HTML report tests').to.equal(false);
            expect(isPackaged('tools/html-report/tests/'), 'HTML report test sources').to.equal(false);
            expect(isPackaged('tools/html-report/requirements/'), 'HTML report feature files').to.equal(false);
            expect(isPackaged('tools/html-report/design.md'), 'HTML report design doc').to.equal(false);
        });

        it('excludes the adapters module beyond the driver', () => {
            const ofTheModule = (entry: string) => entry.startsWith('adapters/') || entry.startsWith('dist/adapters/');
            const ofTheDriver = (entry: string) => entry.startsWith('adapters/driver/src/') || entry.startsWith('dist/adapters/driver/src/');

            expect(files.filter((entry) => ofTheModule(entry) && !ofTheDriver(entry)), 'adapters paths in the manifest outside the driver sub-module\'s source').to.deep.equal([]);
        });
    });

    describe('The shipped type declarations', () => {
        before(function () {
            this.timeout(300_000);
            install();
        });

        RUNNERS.forEach((runner) => {
            it(`resolve under nodenext module resolution and type the context through the entry point named in \`types\`, in both versions of the project: ${runner}`, () => {
                run('npm', ['run', 'typecheck'], installDirectory(runner));
            });
        });
    });

    describe('The public surface', () => {
        // The tarball is the same in every project, so one installation stands for all of them.
        const mochaProject = installDirectory('mocha');
        const resolveFromProject = (specifier: string): string => createRequire(path.join(mochaProject, 'index.js')).resolve(specifier);

        before(function () {
            this.timeout(300_000);
            ensureInstalled('mocha');
        });

        it('exports the package root, the runners\' entry points and the HTML report alone', () => {
            const { exports } = JSON.parse(fs.readFileSync(path.join(mochaProject, 'node_modules/exempla/package.json'), 'utf8')) as { exports: Record<string, unknown> };

            expect(Object.keys(exports), 'the specifiers the installed package\'s exports map admits').to.deep.equal(['.', './mocha', './vitest', './playwright', './wdio', './html-report']);
        });

        it('exports the record format version and no control surface from the package root', async () => {
            const root = await import(pathToFileURL(resolveFromProject('exempla')).href) as Record<string, unknown>;

            expect(Object.keys(root).sort(), 'the package root\'s runtime exports, resolved from the consumer\'s installation').to.deep.equal(['RECORD_FORMAT_VERSION', 'acceptanceReport', 'feature', 'logger']);
            expect(root.RECORD_FORMAT_VERSION, 'the record format version the package root exports').to.equal(1);
        });

        it('exports htmlReport alone from the HTML report subpath', async () => {
            const subpath = await import(pathToFileURL(resolveFromProject('exempla/html-report')).href) as Record<string, unknown>;

            expect(Object.keys(subpath), 'the HTML report subpath\'s runtime exports, resolved from the consumer\'s installation').to.deep.equal(['htmlReport']);
            expect(subpath.htmlReport, 'the HTML report renderer').to.be.a('function');
        });

        it('refuses a deep import', () => {
            ['exempla/dist/utils/logger/src/index.js', 'exempla/utils/logger/src/index.ts'].forEach((specifier) => {
                expect(() => resolveFromProject(specifier), `resolving "${specifier}" from the consumer's installation`).to.throw().with.property('code', 'ERR_PACKAGE_PATH_NOT_EXPORTED');
            });
        });
    });

    describe('The example projects', () => {
        const SHARED = ['requirements', 'exempla.config.ts', 'setup.ts', 'report.ts'];

        const filesOf = (project: string, entries: string[]): Record<string, string> => Object.fromEntries(entries
            .flatMap((entry) => (fs.statSync(path.join(project, entry)).isDirectory()
                ? fs.readdirSync(path.join(project, entry), { recursive: true, encoding: 'utf8' }).map((file) => path.join(entry, file))
                : [entry]))
            .filter((file) => fs.statSync(path.join(project, file)).isFile())
            .map((file) => [file.split(path.sep).join('/'), fs.readFileSync(path.join(project, file), 'utf8')]));

        it('hold identical copies of the feature files, Exempla configuration, per-process setup and report script', () => {
            RUNNERS.forEach((runner) => SHARED.forEach((entry) => {
                expect(fs.existsSync(path.join(exampleDirectory(runner), entry)), `${entry} in the ${runner} project`).to.equal(true);
            }));

            const [first, ...others] = RUNNERS.map((runner) => ({ runner, files: filesOf(exampleDirectory(runner), SHARED) }));
            expect(Object.keys(first.files).length, `the shared files in the ${first.runner} project`).to.be.at.least(1);

            others.forEach(({ runner, files }) => {
                expect(files, `the shared files in the ${runner} project, against the ${first.runner} project's`).to.deep.equal(first.files);
            });
        });

        RUNNERS.forEach((runner) => {
            it(`lint clean under the project's own configuration, on the packed release: ${runner}`, function () {
                this.timeout(300_000);
                ensureInstalled(runner);

                run('npm', ['run', 'lint'], installDirectory(runner));
            });
        });
    });
});
