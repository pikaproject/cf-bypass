import type { Browser, Page } from 'rebrowser-puppeteer-core';
import type { ProxyOptions } from './br';

export function parseProxy(value: unknown): ProxyOptions | undefined {
    if (value === undefined) return;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('Konfigurasi proxy tidak valid. Isi host dan port proxy.');
    }

    const data = value as Record<string, unknown>;
    const host = typeof data.host === 'string' ? data.host.trim() : '';
    const port = Number(data.port);
    if (!/^(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])$/.test(host)
        || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Host atau port proxy tidak valid. Periksa pengaturannya.');
    }
    if ((data.username !== undefined || data.password !== undefined)
        && (typeof data.username !== 'string' || typeof data.password !== 'string')) {
        throw new Error('Isi username dan password proxy secara lengkap.');
    }

    return {
        host,
        port,
        username: data.username as string | undefined,
        password: data.password as string | undefined,
    };
}

export async function createRequestPage(browser: Browser, proxy?: ProxyOptions, isolated = false) {
    const context = proxy || isolated
        ? await browser.createBrowserContext(proxy ? { proxyServer: `http://${proxy.host}:${proxy.port}` } : {})
        : undefined;
    let page: Page | undefined;

    try {
        page = await (context || browser).newPage();
        if (proxy?.username !== undefined && proxy.password !== undefined) {
            await page.authenticate({ username: proxy.username, password: proxy.password });
        }
        await page.goto('about:blank');
        await page.setRequestInterception(true);
        page.on('request', async request => {
            if (['image', 'stylesheet', 'font', 'media'].includes(request.resourceType())) {
                await request.abort();
            } else {
                await request.continue();
            }
        });

        return { page, context };
    } catch (error) {
        if (context) {
            await context.close().catch(() => {});
        } else if (page) {
            await page.close().catch(() => {});
        }
        throw error;
    }
}
