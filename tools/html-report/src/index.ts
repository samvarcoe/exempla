import type { AcceptanceReport } from '../../../core/src/index.ts';
import { noMatch } from './filter.ts';
import { SPRITE } from './icons.ts';
import { escape } from './markup.ts';
import { bar, runDetails, title } from './run.ts';
import { SCRIPT } from './script.ts';
import { feature } from './specification.ts';
import { STYLES } from './styles.ts';

export const htmlReport = (report: AcceptanceReport): string => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title(report))}</title>
<style>${STYLES}</style>
</head>
<body>
${SPRITE}
${bar(report)}
<main class="page">
${runDetails(report)}
${noMatch()}
${report.features.map(feature).join('\n')}
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
