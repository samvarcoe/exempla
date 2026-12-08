import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export const runFile = (name: string): string =>
    path.join(fs.mkdtempSync(path.join(os.tmpdir(), path.sep)), name);

export const takeFile = (file: string): string | undefined => {
    const written = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
    fs.rmSync(path.dirname(file), { recursive: true });

    return written;
};
