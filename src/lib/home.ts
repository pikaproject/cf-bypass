export default function renderHome(version: string, ready: boolean) {
    return `<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${ready ? '' : '<meta http-equiv="refresh" content="3">'}
    <title>CF Bypass</title>
    <style>
        :root { color-scheme: dark; font-family: system-ui, sans-serif; background: #101119; color: #ededf5; }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 56px 20px; }
        main { max-width: 860px; margin: auto; }
        header { margin-bottom: 32px; }
        .brand { color: #aaa6c6; font-size: 13px; font-weight: 600; letter-spacing: .12em; }
        .heading { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin: 12px 0; }
        h1 { font-size: clamp(28px, 5vw, 40px); letter-spacing: -.04em; margin: 0; }
        .version { color: #c6baff; background: #272237; padding: 5px 12px; border-radius: 20px; font-size: 13px; }
        .status { display: flex; align-items: center; gap: 9px; color: ${ready ? '#9ee2bd' : '#edca8a'}; font-size: 14px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
        section { padding: 28px; background: #191a25; border: 1px solid #2c2d3d; border-radius: 16px; }
        h2 { font-size: 20px; margin: 0 0 22px; }
        h3 { font-size: 15px; margin: 24px 0 8px; }
        p { color: #b7b8cb; font-size: 14px; line-height: 1.7; margin: 8px 0; }
        code { font-family: ui-monospace, Consolas, monospace; font-size: 13px; }
        p code { color: #dbd2ff; }
        pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #101119; border: 1px solid #2c2d3d; border-radius: 9px; padding: 18px; line-height: 1.8; margin: 12px 0 20px; }
        .address { display: inline-flex; gap: 12px; align-items: center; background: #101119; border: 1px solid #2c2d3d; padding: 10px 14px; border-radius: 8px; }
        .method { color: #9ee2bd; font-size: 11px; font-weight: 700; }
        footer { color: #818399; font-size: 12px; padding: 20px 0; }
        @media (max-width: 540px) { body { padding: 32px 16px; } section { padding: 20px; } }
    </style>
</head>
<body>
    <main>
        <header>
            <div class="brand">CF BYPASS</div>
            <div class="heading">
                <h1>${ready ? 'CF Bypass Ready' : 'CF Bypass'}</h1>
                <span class="version">Versi ${version}</span>
            </div>
            <div class="status" role="status"><span class="dot" aria-hidden="true"></span>${ready ? 'Siap digunakan' : 'Sedang menyiapkan layanan. Tunggu sebentar.'}</div>
        </header>
        <section aria-labelledby="usage-title">
            <h2 id="usage-title">Cara pakai</h2>
            <div class="address"><span class="method">POST</span><code>/cloudflare</code></div>
            <p>Kirim alamat situs dengan mode <code>iuam</code>, <code>turnstile</code>, atau <code>exe</code>. Untuk Turnstile, sertakan site key situs tujuan.</p>
            <h3>Uji dengan Python</h3>
            <p>Jalankan dari folder proyek yang berisi <code>test_client.py</code>.</p>
            <pre><code id="python-example">python test_client.py "https://contoh.com" --url "http://localhost:8742" --mode turnstile --site-key "SITE_KEY"</code></pre>
            <h3>Contoh permintaan Turnstile</h3>
            <pre><code>{
  "mode": "turnstile",
  "domain": "https://contoh.com",
  "siteKey": "SITE_KEY"
}</code></pre>
            <h3>Contoh permintaan IUAM</h3>
            <pre><code>{
  "mode": "iuam",
  "domain": "https://contoh.com"
}</code></pre>
            <p>Gunakan <code>Content-Type: application/json</code> saat mengirim permintaan.</p>
        </section>
        <footer>CF Bypass &middot; Versi ${version}</footer>
    </main>
    <script>
        document.getElementById('python-example').textContent =
            'python test_client.py "https://contoh.com" --url "' + window.location.origin + '" --mode turnstile --site-key "SITE_KEY"';
    </script>
</body>
</html>`;
}
