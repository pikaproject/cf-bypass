import { expect, test } from 'bun:test';
import { createRequestPage } from '../lib/browser/proxy';

function browserFor(fail = false) {
    const calls: any[] = [];
    const page = {
        authenticate: async (credentials: any) => { calls.push(['authenticate', credentials]); },
        goto: async (url: string) => {
            calls.push(['goto', url]);
            if (fail) throw new Error('Navigation failed');
        },
        setRequestInterception: async () => {},
        on: () => {},
    };
    const context = {
        newPage: async () => page,
        close: async () => { calls.push(['close']); },
    };
    const browser = {
        createBrowserContext: async (options: any) => { calls.push(['context', options]); return context; },
        newPage: async () => { calls.push(['default']); return page; },
    };
    return { browser, context, page, calls };
}

test('exe memakai konteks terpisah meskipun tanpa proxy', async () => {
    const fixture = browserFor();
    const result = await createRequestPage(fixture.browser as any, undefined, true);
    expect(result.context).toBe(fixture.context);
    expect(fixture.calls).toEqual([['context', {}], ['goto', 'about:blank']]);
});

test('proxy dan autentikasi tetap dipakai pada konteks terpisah', async () => {
    const fixture = browserFor();
    await createRequestPage(fixture.browser as any, { host: 'proxy.example', port: 8080, username: 'user', password: 'pass' }, true);
    expect(fixture.calls).toEqual([
        ['context', { proxyServer: 'http://proxy.example:8080' }],
        ['authenticate', { username: 'user', password: 'pass' }],
        ['goto', 'about:blank'],
    ]);
});

test('mode lama tanpa proxy tetap memakai konteks bawaan', async () => {
    const fixture = browserFor();
    const result = await createRequestPage(fixture.browser as any);
    expect(result.context).toBeUndefined();
    expect(fixture.calls).toEqual([['default'], ['goto', 'about:blank']]);
});

test('konteks exe ditutup jika halaman gagal dibuka', async () => {
    const fixture = browserFor(true);
    await expect(createRequestPage(fixture.browser as any, undefined, true)).rejects.toThrow('Navigation failed');
    expect(fixture.calls.at(-1)).toEqual(['close']);
});
