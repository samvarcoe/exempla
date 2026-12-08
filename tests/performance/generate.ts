import fs from 'node:fs';
import path from 'node:path';

export const RUNNERS = ['mocha', 'vitest', 'playwright', 'wdio'] as const;
export type Runner = typeof RUNNERS[number];

const TEMPLATE_NAME = 'Performance Template';
const TEMPLATE_FEATURE_PATH = "'template'";

const fixturesDirectory = path.join('tests', 'performance', 'fixtures');
export const exemplaProject = path.join(fixturesDirectory, 'exempla');
export const baselineProject = (runner: Runner): string => path.join(fixturesDirectory, 'baseline', runner);

const toPosix = (target: string): string => target.split(path.sep).join('/');

export interface GeneratedLoad {
    exemplaFiles: string[];
    baselineFiles: Partial<Record<Runner, string[]>>;
}

// One Exempla load serves every runner; each runner's baseline has a load of its own.
export const generateFixtures = (root: string, runners: Runner[], files: number): GeneratedLoad => {
    const featureTemplate = fs.readFileSync(path.join(exemplaProject, 'template.feature'), 'utf8');
    const specTemplate = fs.readFileSync(path.join(exemplaProject, 'template.spec.ts'), 'utf8');

    const requirementsDirectory = path.join(root, 'exempla', 'requirements');
    const exemplaSpecDirectory = path.join(root, 'exempla', 'specs');

    fs.rmSync(root, { recursive: true, force: true });
    [requirementsDirectory, exemplaSpecDirectory].forEach((directory) => fs.mkdirSync(directory, { recursive: true }));

    const load: GeneratedLoad = { exemplaFiles: [], baselineFiles: {} };

    for (let index = 0; index < files; index++) {
        const id = String(index).padStart(3, '0');
        fs.writeFileSync(path.join(requirementsDirectory, `feature_${id}.feature`), featureTemplate.replaceAll(TEMPLATE_NAME, `Performance Feature ${id}`));
        fs.writeFileSync(path.join(exemplaSpecDirectory, `feature_${id}.spec.ts`), specTemplate.replaceAll(TEMPLATE_FEATURE_PATH, `'feature_${id}'`));
        load.exemplaFiles.push(toPosix(path.relative(exemplaProject, path.join(exemplaSpecDirectory, `feature_${id}.spec.ts`))));
    }

    for (const runner of runners) {
        const baselineTemplate = fs.readFileSync(path.join(baselineProject(runner), 'template.spec.ts'), 'utf8');
        const baselineSpecDirectory = path.join(root, 'baseline', runner, 'specs');

        fs.mkdirSync(baselineSpecDirectory, { recursive: true });

        load.baselineFiles[runner] = Array.from({ length: files }, (_, index) => {
            const id = String(index).padStart(3, '0');
            const specPath = path.join(baselineSpecDirectory, `feature_${id}.spec.ts`);

            fs.writeFileSync(specPath, baselineTemplate.replaceAll(TEMPLATE_NAME, `Performance Feature ${id}`));

            return toPosix(path.relative(baselineProject(runner), specPath));
        });
    }

    return load;
};
