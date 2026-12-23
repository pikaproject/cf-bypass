interface TurnstileData {
    domain: string;
    siteKey: string;
    proxy?: {
        username?: string;
        password?: string;
    };
}

async function turnstile({ domain, proxy, siteKey }: TurnstileData, page: any) {
    if (!domain) throw new Error("Missing domain parameter");
    if (!siteKey) throw new Error("Missing siteKey parameter");

    const timeout = (global as any).timeOut || 60000;
    const deadline = Date.now() + timeout;

    try {
        if (proxy?.username && proxy?.password) {
            await page.authenticate({
                username: proxy.username,
                password: proxy.password,
            });
        }

        const htmlContent = `
        <div class="turnstile"></div>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit" defer></script>
        <script>
          window.onloadTurnstileCallback = function () {
            turnstile.render('.turnstile', {
              sitekey: ${JSON.stringify(siteKey).replace(/</g, '\\u003c')},
              callback: function (token) {
                var c = document.createElement('input');
                c.type = 'hidden';
                c.name = 'cf-response';
                c.value = token;
                document.body.appendChild(c);
              },
              'error-callback': function (code) {
                console.error('Turnstile widget error:', code);
                var c = document.createElement('input');
                c.type = 'hidden';
                c.name = 'cf-error';
                c.value = String(code);
                document.body.appendChild(c);
                return true;
              },
            });
          };
        </script>
    `;

        await page.setRequestInterception(true);
        page.removeAllListeners("request");
        page.on("request", async (request: any) => {
            const reqUrl = request.url();
            if ([domain, domain + "/"].includes(reqUrl) && request.resourceType() === "document") {
                await request.respond({
                    status: 200,
                    contentType: "text/html",
                    body: htmlContent,
                });
            } else if (
                reqUrl.includes("challenges.cloudflare.com") ||
                reqUrl.includes("/cdn-cgi/challenge-platform/")
            ) {
                await request.continue();
            } else {
                await request.abort();
            }
        });

        await page.goto(domain, {
            waitUntil: "domcontentloaded",
            timeout: Math.max(1, deadline - Date.now()),
        });

        await page.waitForSelector('[name="cf-response"], [name="cf-error"]', {
            timeout: Math.max(1, deadline - Date.now()),
        });

        const result = await page.evaluate(() => {
            return {
                token: document.querySelector('[name="cf-response"]')?.getAttribute('value'),
                error: document.querySelector('[name="cf-error"]')?.getAttribute('value'),
            };
        });

        if (result.error) {
            console.error("Turnstile widget failed:", result.error);
            throw new Error("Verifikasi gagal. Coba buka situs tujuan untuk melanjutkan verifikasi.");
        }
        const token = result.token;
        if (!token || token.length < 10) throw new Error("Failed to get token");
        return token;

    } catch (e) {
        if (e instanceof Error && e.name === "TimeoutError") {
            console.error("Turnstile request timed out:", e);
            throw new Error("Waktu tunggu habis. Coba lagi beberapa saat lagi.");
        }
        throw e;
    }
}

export = turnstile;
