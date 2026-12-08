import { traceHook } from '../../../../../../src/trace.ts';

traceHook('recorded as the file loads');

throw new Error('the fixture refuses to load after recording');
