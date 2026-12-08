import { writeFileSync } from 'node:fs';
import { acceptanceReport } from 'exempla';
import { htmlReport } from 'exempla/html-report';

// Reads the last run's record back, and renders it as one page to open in a browser or attach anywhere.
writeFileSync('output/acceptance.html', htmlReport(acceptanceReport('output/acceptance.jsonl')));
