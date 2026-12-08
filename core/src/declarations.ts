import * as fs from 'node:fs';
import * as path from 'node:path';

import { toPosix } from './stream.ts';

export const DECLARATION_SHAPE = '<root>/**/*<suffix>';

type Shape = { root: string; suffix: string };

const SHAPE = /(?<root>.+)\/\*\*\/\*(?<suffix>[^/]+)$/;

// The characters that open glob syntax in Node 24.14: wildcards, classes, braces, extglob groups and escapes.
// Refusing every `(` covers `@(`, `+(` and `!(` at the cost of a literal parenthesis.
const GLOB_SYNTAX = /[*?[{(\\]/;

export const shapeOf = (declaration: string): Shape | undefined => {
    const groups = SHAPE.exec(toPosix(declaration))?.groups;

    if (groups === undefined) {
        return undefined;
    }

    const { root, suffix } = groups;

    if (GLOB_SYNTAX.test(root) || GLOB_SYNTAX.test(suffix) || path.posix.normalize(root) === '.') {
        return undefined;
    }

    return { root, suffix };
};

// The walk and the matcher fold case in a wildcard segment on macOS (Node 24.14), and the suffix sits in one.
// So both check it again. The launching process checked every shape.
const hasSuffix = (file: string, declaration: string): boolean => file.endsWith(shapeOf(declaration)!.suffix);

export const filesDeclared = (declaration: string): string[] =>
    fs.globSync(declaration, { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => toPosix(path.join(entry.parentPath, entry.name)))
        .filter((file) => hasSuffix(file, declaration))
        .sort();

export const pathBelowRoot = (file: string, declaration: string): string => {
    const { root, suffix } = shapeOf(declaration)!;

    return toPosix(path.relative(path.resolve(root), path.resolve(file))).slice(0, -suffix.length);
};

export const fileAt = (pathBelow: string, declaration: string): string => {
    const { root, suffix } = shapeOf(declaration)!;

    return toPosix(path.relative(process.cwd(), path.resolve(root, `${pathBelow}${suffix}`)));
};

export const isDeclared = (file: string, declaration: string): boolean => {
    const resolved = path.resolve(file);
    const target = toPosix(path.isAbsolute(declaration) ? resolved : path.relative(process.cwd(), resolved));
    // Drop every `./` that opens the pattern or a segment: the walk ignores it, the matcher does not.
    const pattern = toPosix(declaration).replace(/(?<=^|\/)\.\//g, '');

    return path.posix.matchesGlob(target, pattern) && hasSuffix(target, declaration);
};
