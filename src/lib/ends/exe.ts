const hosts = new Set(['exe.io', 'www.exe.io', 'exeygo.com', 'www.exeygo.com']);

async function exe({ domain }: { domain: string }, page: any) {
    let source: URL;
    try {
        source = new URL(domain);
    } catch {
        throw new Error('Tautan exe.io tidak valid. Periksa lalu coba lagi.');
    }
    if (!['http:', 'https:'].includes(source.protocol) || !hosts.has(source.hostname)
        || source.username || source.password || source.port
        || !/^\/[a-zA-Z0-9_-]+\/?$/.test(source.pathname)) {
        throw new Error('Tautan exe.io tidak valid. Periksa lalu coba lagi.');
    }

    const code = source.pathname.replace(/^\/|\/$/g, '');
    const deadline = Date.now() + ((global as any).timeOut || 60000);
    let destination = '';
    let failure = '';

    const handleResponse = (response: any) => {
        const request = response.request();
        const current = new URL(response.url());
        if (request.method() !== 'POST' || !hosts.has(current.hostname)
            || current.pathname !== `/go/${code}` || response.status() < 300 || response.status() >= 400) {
            return;
        }
        const location = response.headers().location;
        if (!location) {
            return;
        }
        try {
            const target = new URL(location, current);
            if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
                failure = 'Tautan tujuan exe.io tidak valid. Silakan coba lagi.';
            } else if (!hosts.has(target.hostname)) {
                destination = target.href;
            }
        } catch {
            failure = 'Tautan tujuan exe.io tidak valid. Silakan coba lagi.';
        }
    };

    await page.setRequestInterception(true);
    page.removeAllListeners('request');
    page.on('request', async (request: any) => {
        if (request.isInterceptResolutionHandled()) {
            return;
        }
        const target = new URL(request.url());
        if (request.isNavigationRequest() && request.frame() === page.mainFrame() && !hosts.has(target.hostname)) {
            await request.abort().catch(() => {});
        } else {
            await request.continue().catch(() => {});
        }
    });
    page.on('response', handleResponse);

    try {
        const first = await page.goto(`https://exeygo.com/${code}`, {
            waitUntil: 'domcontentloaded',
            timeout: Math.max(1, deadline - Date.now()),
        });
        if (first && first.status() >= 400) {
            throw new Error('Tautan exe.io tidak dapat dibuka. Periksa lalu coba lagi.');
        }
        while (Date.now() < deadline) {
            if (destination) {
                return { url: destination };
            }
            if (failure) {
                throw new Error(failure);
            }
            await page.bringToFront();
            try {
                await page.waitForFunction(() => {
                    const button = document.querySelector<HTMLButtonElement>('#submit-button');
                    return button && !button.disabled && button.getBoundingClientRect().height > 0;
                }, { timeout: Math.min(1000, Math.max(1, deadline - Date.now())) });
                if (!destination) {
                    await page.focus('#submit-button');
                    await page.keyboard.press('Enter');
                }
            } catch (error: any) {
                if (error.name !== 'TimeoutError' && !destination) {
                    throw error;
                }
            }
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        throw new Error('Exe.io belum selesai memproses tautan. Silakan coba lagi.');
    } finally {
        page.off('response', handleResponse);
    }
}

export = exe;
