import type { TestProject } from 'vitest/node';

// The resolved configuration's type omits `fileParallelism`, folded into `maxWorkers`, but the object
// still carries it (Vitest 5.0.2).
export default function provideSettings(project: TestProject): void {
    const { pool, isolate, sequence, maxWorkers } = project.config;
    const { fileParallelism } = project.config as { fileParallelism?: boolean };

    project.provide('runnerSettings', { pool, isolate, fileParallelism, concurrent: sequence.concurrent, maxWorkers });
}
