// Every reporter maps its runner's state names onto this vocabulary by name, and infers nothing. It
// writes one verdict per test the runner reports, at the path the test registered, in the state the
// runner assigned.
export type EvidenceState = 'passed' | 'failed' | 'skipped';

export interface Verdict {
    // Each enclosing suite, outermost first, and nothing else
    path: string[];
    name: string;
    state: EvidenceState;
    // A failed test's stated message, stripped of the escape sequences assertion libraries colour it
    // with, or the reason a skipped test's skip was given
    reason?: string;
}

export type Evidence = Verdict[];

// Written once, when the run ends, so a run that left no file is one the runner did not
// conclude. An error outside any test has no test to carry a verdict, so it goes in `errors`.
export interface EvidenceFile {
    evidence: Evidence;
    errors: string[];
}

// Names the evidence file in the runner's environment, for a reporter its runner passes no options.
export const EVIDENCE_FILE = 'REPORTER_EVIDENCE_FILE';
