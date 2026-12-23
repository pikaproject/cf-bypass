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
