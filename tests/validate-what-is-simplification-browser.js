// CHROMIUM_PATH=/path/to/chromium node tests/validate-what-is-simplification-browser.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');

(async () => {
    const server = http.createServer((request, response) => {
        const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
        if (!file.startsWith(root + path.sep)) return response.writeHead(404).end();
        try {
            response.setHeader('Content-Type', ({'.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.json':'application/json'})[path.extname(file)] || 'application/octet-stream');
            response.end(fs.readFileSync(file));
        } catch { response.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH || undefined,
            args:['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
        const page = await browser.newPage({viewport:{width:1000,height:850}, reducedMotion:'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('https://**', route => route.abort());
        await page.goto(`http://127.0.0.1:${server.address().port}/What-is-exploded-algebra.html`);
        const demo = page.locator('[data-worked-simplification]');
        const position = demo.locator('[data-carousel-position]');
        const play = demo.locator('[data-carousel-play]');
        assert.equal(await demo.locator('figure').count(), 10);
        assert.equal(await demo.locator('svg[role="img"]').count(), 10, 'Every recorded expression has an exploded diagram');
        assert.deepEqual(await page.locator('[id]').evaluateAll(elements => {
            const ids = elements.map(element => element.id);
            return ids.filter((id, index) => ids.indexOf(id) !== index);
        }), [], 'The original and rendered diagrams never share drawing IDs');
        assert.equal(await position.textContent(), '1 of 10');
        await demo.locator('[data-carousel-next]').click();
        assert.equal(await position.textContent(), '2 of 10');
        await demo.locator('[data-carousel-previous]').click();
        assert.equal(await position.textContent(), '1 of 10');
        const track = demo.locator('[data-carousel-track]');
        await track.press('End');
        assert.equal(await position.textContent(), '10 of 10');
        assert((await demo.locator('figure').last().textContent()).includes('22x + 10'));
        await page.clock.install();
        await play.click();
        assert.equal(await position.textContent(), '1 of 10', 'Playing from the end restarts the complete simplification');
        assert.equal(await play.getAttribute('aria-pressed'), 'true');
        await page.clock.runFor(2600);
        assert.equal(await position.textContent(), '2 of 10');
        await play.click();
        await page.clock.runFor(5200);
        assert.equal(await position.textContent(), '2 of 10', 'Pause stops advancement');
        await play.click();
        await page.clock.runFor(8 * 2600);
        assert.equal(await position.textContent(), '10 of 10');
        assert.equal(await play.getAttribute('aria-pressed'), 'false', 'Playback stops at the final expression');
        const photos = page.locator('[aria-label="Exploded-view examples"]');
        assert.equal(await photos.locator('figure').count(), 3);
        await photos.locator('[data-carousel-next]').click();
        assert.equal(await photos.locator('[data-carousel-position]').textContent(), '2 of 3', 'The object carousel remains independent');
        await page.setViewportSize({width:320,height:750});
        await track.press('Home');
        assert.equal(await position.textContent(), '1 of 10');
        const bounds = await demo.boundingBox();
        assert(bounds.x >= 0 && bounds.x + bounds.width <= 320, 'The worked example fits a phone screen');
        assert.deepEqual(errors, []);
        console.log('All ten exploded diagrams, step controls, complete playback, pause/replay, phone layout and the existing photo carousel passed.');
    } finally {
        await browser?.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => {console.error(error); process.exitCode = 1;});
