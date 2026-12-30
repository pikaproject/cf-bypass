import { afterEach, expect, test } from 'bun:test';
import exe from '../lib/ends/exe';

const previousTimeout = (global as any).timeOut;

afterEach(() => {
    (global as any).timeOut = previousTimeout;
});

function response(url: string, method = 'POST', location = 'https://modsfire.com/example', status = 302) {
    return {
        url: () => url,
        request: () => ({ method: () => method }),
        status: () => status,
        headers: () => ({ location }),
    };
}

function pageFor(responses: any[] = []) {
    const listeners = new Map<string, any>();
    const page = {
        pressed: 0,
        foreground: false,
        navigated: '',
        listeners,
        setRequestInterception: async () => {},
        removeAllListeners: (event: string) => listeners.delete(event),
        on: (event: string, handler: any) => listeners.set(event, handler),
        off: (event: string) => listeners.delete(event),
        mainFrame: () => 'main',
        goto: async (url: string) => {
            page.navigated = url;
            return { status: () => 200 };
        },
        waitForFunction: async () => {},
        focus: async () => {},
        bringToFront: async () => { page.foreground = true; },
        keyboard: {
            press: async (key: string) => {
                expect(key).toBe('Enter');
                expect(page.foreground).toBe(true);
                page.pressed++;
                for (const item of responses) {
                    listeners.get('response')(item);
                }
            },
        },
    };
    return page;
}

test('menolak domain asing dan URL tanpa alias sebelum membuka browser', async () => {
    const page = pageFor();
    for (const domain of ['https://example.com/id', 'https://exe.io/', 'https://exe.io/go/id', 'https://user@exe.io/id', 'ftp://exe.io/id']) {
        await expect(exe({ domain }, page)).rejects.toThrow('Tautan exe.io tidak valid');
    }
    expect(page.navigated).toBe('');
});

test('mengambil hanya pengalihan dari formulir akhir alias yang diminta', async () => {
    const page = pageFor([
        response('https://exeygo.com/locale', 'POST', 'https://ads.example/'),
        response('https://exeygo.com/go/different', 'POST', 'https://ads.example/'),
        response('https://exeygo.com/go/Example', 'GET', 'https://ads.example/'),
        response('https://exeygo.com/go/Example'),
    ]);
    const result = await exe({ domain: 'https://exe.io/Example' }, page);
    expect(result).toEqual({ url: 'https://modsfire.com/example' });
    expect(page.navigated).toBe('https://exeygo.com/Example');
    expect(page.pressed).toBe(1);
    expect(page.listeners.has('response')).toBe(false);
    const calls: string[] = [];
    await page.listeners.get('request')({
        isInterceptResolutionHandled: () => false,
        url: () => result.url,
        isNavigationRequest: () => true,
        frame: () => 'main',
        abort: async () => calls.push('abort'),
        continue: async () => calls.push('continue'),
    });
    expect(calls).toEqual(['abort']);
});

test('menolak skema tujuan yang tidak valid', async () => {
    const page = pageFor([response('https://exeygo.com/go/Example', 'POST', 'javascript:alert(1)')]);
    await expect(exe({ domain: 'https://exeygo.com/Example' }, page)).rejects.toThrow('Tautan tujuan exe.io tidak valid');
    expect(page.listeners.has('response')).toBe(false);
});

test('hasil tetap dikembalikan jika navigasi tujuan dibatalkan', async () => {
    const page = pageFor();
    page.keyboard.press = async () => {
        page.listeners.get('response')(response('https://exeygo.com/go/Example'));
        throw new Error('Navigation aborted');
    };
    expect(await exe({ domain: 'https://exeygo.com/Example' }, page)).toEqual({ url: 'https://modsfire.com/example' });
});

test('berhenti pada batas waktu dan melepas listener', async () => {
    (global as any).timeOut = 15;
    const page = pageFor();
    await expect(exe({ domain: 'https://exeygo.com/Example' }, page)).rejects.toThrow('Exe.io belum selesai');
    expect(page.listeners.has('response')).toBe(false);
});
