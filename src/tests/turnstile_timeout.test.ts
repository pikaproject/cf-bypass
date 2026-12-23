import { afterEach, expect, test } from "bun:test";
import turnstile from "../lib/ends/turnstile";

const previousTimeout = (global as any).timeOut;

afterEach(() => {
    (global as any).timeOut = previousTimeout;
});

test("batas waktu mengembalikan error tanpa mematikan proses", async () => {
    (global as any).timeOut = 20;
    const page = {
        setRequestInterception: async () => {},
        removeAllListeners: () => {},
        on: () => {},
        goto: async (_url: string, options: any) => {
            expect(options.timeout).toBeGreaterThan(0);
            expect(options.timeout).toBeLessThanOrEqual(20);
        },
        waitForSelector: async () => {
            await Bun.sleep(40);
            const error = new Error("Waiting for selector failed");
            error.name = "TimeoutError";
            throw error;
        },
    };

    await expect(turnstile({
        domain: "https://example.invalid",
        siteKey: "test-key",
    }, page)).rejects.toThrow("Waktu tunggu habis. Coba lagi beberapa saat lagi.");
});

test("skrip resmi dimuat dan kegagalan widget langsung dikembalikan", async () => {
    let handleRequest: any;
    let forwarded = 0;
    const page = {
        setRequestInterception: async () => {},
        removeAllListeners: () => {},
        on: (_event: string, handler: any) => { handleRequest = handler; },
        goto: async () => {
            for (const url of [
                "https://challenges.cloudflare.com/turnstile/v0/b/88d68f5d5ea3/api.js",
                "https://challenges.cloudflare.com/reports/v0/post",
            ]) {
                await handleRequest({
                    url: () => url,
                    continue: async () => { forwarded++; },
                    abort: async () => { throw new Error("Permintaan resmi diblokir"); },
                    respond: async () => { throw new Error("Skrip resmi diganti"); },
                });
            }
        },
        waitForSelector: async (selector: string) => {
            expect(selector).toContain('[name="cf-error"]');
        },
        evaluate: async () => ({ token: null, error: "600010" }),
    };

    await expect(turnstile({
        domain: "https://example.invalid",
        siteKey: "test-key",
    }, page)).rejects.toThrow("Verifikasi gagal.");
    expect(forwarded).toBe(2);
});

test("hasil verifikasi yang berhasil tetap dikembalikan", async () => {
    const page = {
        setRequestInterception: async () => {},
        removeAllListeners: () => {},
        on: () => {},
        goto: async () => {},
        waitForSelector: async () => {},
        evaluate: async () => ({ token: "test-response-value", error: null }),
    };

    expect(await turnstile({
        domain: "https://example.invalid",
        siteKey: "test-key",
    }, page)).toBe("test-response-value");
});
