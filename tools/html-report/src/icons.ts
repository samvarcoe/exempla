import type { Status } from '../../../core/src/index.ts';
import type { FoldLevel } from './folding.ts';

// One mark per status, the information mark, and one per folding level. Drawn once here and used by reference, so the page stays one file with nothing to load.
export type IconName = Status | FoldLevel | 'info';

const SYMBOLS: Record<IconName, string> = {
    failed: '<path d="M4 4l8 8M12 4l-8 8"/>',
    inconclusive: '<path d="M5.4 5.9a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2"/><path d="M8 13v.01"/>',
    unstable: '<path d="M1.5 8c1.1-3.6 2.2-3.6 3.25 0s2.15 3.6 3.25 0 2.15-3.6 3.25 0 2.15 3.6 3.25 0"/>',
    blocked: '<circle cx="8" cy="8" r="5.5"/><path d="M4.1 4.1l7.8 7.8"/>',
    passed: '<path d="M3 8.6l3.4 3.4L13 4.6"/>',
    skipped: '<path d="M3.5 4l4 4-4 4M8.5 4l4 4-4 4"/>',
    unbound: '<circle cx="8" cy="8" r="5.5" stroke-dasharray="2.3 2.3"/>',
    unimplemented: '<circle cx="8" cy="8" r="5.5"/>',
    info: '<circle cx="8" cy="8" r="6.25"/><path d="M8 7.4v3.7"/><path d="M8 4.9v.01"/>',
    'fold-all': '<path d="M4.5 2.5L8 6l3.5-3.5M4.5 13.5L8 10l3.5 3.5"/>',
    'scenario-titles': '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
    'unfold-all': '<path d="M4.5 6L8 2.5 11.5 6M4.5 10L8 13.5 11.5 10"/>',
};

export const SPRITE = `<svg class="sprite" width="0" height="0" aria-hidden="true"><defs>
${Object.entries(SYMBOLS).map(([name, shape]) => `<symbol id="icon-${name}" viewBox="0 0 16 16">${shape}</symbol>`).join('\n')}
</defs></svg>`;

export const icon = (name: IconName): string => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
