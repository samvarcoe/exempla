import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox, selectors, webkit } from '@playwright/test';
import type { Browser, BrowserContextOptions, BrowserType } from '@playwright/test';
import { HtmlReportPage } from './ui-model/html-report-page.ts';

const ENGINES: Record<string, BrowserType> = { chromium, firefox, webkit };

export type Engine = {
    name: string;
    open: (url: string, context?: BrowserContextOptions) => Promise<HtmlReportPage>;
};

export type OpenOptions = { fragment?: string; context?: BrowserContextOptions };

// Call within the spec's root suite, so the browsers launch once per spec file.
export const useEngines = (): { onEveryEngine: (html: string, check: (report: HtmlReportPage, engine: Engine) => Promise<void>, options?: OpenOptions) => Promise<void> } => {
    const browsers = new Map<string, Browser>();
    const contexts: { close: () => Promise<void> }[] = [];

    before(async () => {
        selectors.setTestIdAttribute('data-id');
        const names = process.env.ENGINES?.split(',') ?? Object.keys(ENGINES);

        for (const name of names) {
            browsers.set(name, await ENGINES[name].launch());
        }
    });

    after(async () => {
        await Promise.all([...browsers.values()].map((browser) => browser.close()));
    });

    const openOn = (browser: Browser) => async (url: string, context: BrowserContextOptions = {}): Promise<HtmlReportPage> => {
        const browserContext = await browser.newContext(context);
        contexts.push(browserContext);
        const page = await browserContext.newPage();
        const requests: string[] = [];
        page.on('request', (request) => requests.push(request.url()));
        await page.goto(url);

        return new HtmlReportPage(page, requests);
    };

    const onEveryEngine = async (html: string, check: (report: HtmlReportPage, engine: Engine) => Promise<void>, { fragment = '', context = {} }: OpenOptions = {}): Promise<void> => {
        const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-page-'));
        const file = path.join(directory, 'report.html');
        fs.writeFileSync(file, html);

        try {
            for (const [name, browser] of browsers) {
                const open = openOn(browser);

                try {
                    await check(await open(`${pathToFileURL(file).href}${fragment}`, context), { name, open });
                }
                catch (error) {
                    (error as Error).message = `[${name}] ${(error as Error).message}`;
                    throw error;
                }
                finally {
                    await Promise.all(contexts.splice(0).map((browserContext) => browserContext.close()));
                }
            }
        }
        finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    };

    return { onEveryEngine };
};
