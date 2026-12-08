import type { EvidenceFile } from '../../reporter/src/index.ts';
import { runFile, takeFile } from './run-file.ts';

export const evidenceFile = (): string => runFile('evidence.json');

export const takeEvidence = (file: string): EvidenceFile | undefined => {
    const written = takeFile(file);

    return written === undefined ? undefined : JSON.parse(written) as EvidenceFile;
};
