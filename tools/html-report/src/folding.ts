import { icon } from './icons.ts';

// The page's script reads a control's level and sets every fold in its reach to it.
export type FoldLevel = 'fold-all' | 'scenario-titles' | 'unfold-all';

const NAMES: Record<FoldLevel, string> = { 'fold-all': 'Fold all', 'scenario-titles': 'Scenario titles', 'unfold-all': 'Unfold all' };

const controls = (levels: FoldLevel[], prefix = '', placement = ''): string => {
    const buttons = levels.map((level) => `<button type="button" data-id="${prefix}${level}" data-level="${level}" aria-label="${NAMES[level]}" title="${NAMES[level]}">${icon(level)}</button>`);

    return `<span class="controls" role="group" aria-label="Folding"${placement}>${buttons.join('')}</span>`;
};

export const pageControls = (): string => controls(['fold-all', 'scenario-titles', 'unfold-all']);

export const featureControls = (anchorName: string): string => controls(['scenario-titles', 'unfold-all'], 'feature-', ` style="position-anchor: ${anchorName}"`);

export const featureControlsSlot = (anchorName: string): string => `<span class="controls slot" style="anchor-name: ${anchorName}" aria-hidden="true"></span>`;
