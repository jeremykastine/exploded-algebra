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
        // Preserve image geometry without relying on external photo servers.
        const external = route => route.request().resourceType()==='image'
            ? route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#ddd"/></svg>'})
            : route.abort();
        await page.route('https://**', external);
        await page.goto(`http://127.0.0.1:${server.address().port}/What-is-exploded-algebra.html`);
        const pageUrl = page.url();
        async function dragPage(locator, whitespace = false) {
            await locator.scrollIntoViewIfNeeded();
            const rect = await locator.boundingBox();
            const x = rect.x + (whitespace ? 4 : rect.width / 2), y = rect.y + rect.height / 2;
            const before = await page.evaluate(() => scrollY);
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x, y - 65, {steps: 8});
            await page.mouse.up();
            assert(Math.abs(await page.evaluate(() => scrollY) - before - 65) <= 2,
                'Dragging article content or surrounding whitespace scrolls by the mouse movement');
            assert.equal(page.url(), pageUrl, 'Dragging a link or image never navigates');
            assert.equal(await page.evaluate(() => getSelection().toString()), '', 'Text selection does not steal the drag');
        }
        await dragPage(page.locator('h1'));
        await dragPage(page.locator('.intro'));
        await dragPage(page.locator('nav a'));
        await dragPage(page.locator('.expression-example .expression-picture'), true);
        await dragPage(page.locator('.expression-example figcaption'));
        await dragPage(page.locator('#exploded-view-slides .photo-link img').first());
        await dragPage(page.locator('#exploded-view-slides figcaption').first());
        const photoPosition = page.locator('[aria-label="Exploded-view examples"] [data-carousel-position]');
        await dragPage(page.locator('[aria-label="Exploded-view examples"] [data-carousel-next]'));
        assert.equal(await photoPosition.textContent(), '1 of 3', 'Dragging a carousel button never activates it');
        await page.locator('[aria-label="Exploded-view examples"] [data-carousel-next]').click();
        assert.equal(await photoPosition.textContent(), '2 of 3', 'A later click still activates the carousel button');
        await page.locator('[aria-label="Exploded-view examples"] [data-carousel-previous]').click();

        // A drag can begin just outside a player and cross into its iframe on
        // the first movement. It must remain a page drag in the host document.
        const player = page.locator('.inline-exercise iframe').first();
        await player.scrollIntoViewIfNeeded();
        const playerRect = await player.boundingBox(), boundaryX = playerRect.x - 3, boundaryY = playerRect.y + 120;
        const beforeBoundary = await page.evaluate(() => scrollY);
        await page.mouse.move(boundaryX, boundaryY);
        await page.mouse.down();
        await page.mouse.move(boundaryX + 70, boundaryY - 65);
        await page.mouse.up();
        assert(Math.abs(await page.evaluate(() => scrollY) - beforeBoundary - 65) <= 2,
            'Whitespace beside a player keeps scrolling when the pointer enters its iframe');

        const mobile = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
        const phone = await mobile.newPage();
        phone.on('pageerror', error => errors.push(error.message));
        await phone.route('https://**', external);
        await phone.goto(pageUrl);
        const touch = await mobile.newCDPSession(phone);
        const touchDrag = async locator => {
            await locator.scrollIntoViewIfNeeded();
            const r = await locator.boundingBox(), x = r.x + 4, y = r.y + r.height / 2;
            const before = await phone.evaluate(() => scrollY);
            await touch.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y,id:1}]});
            for (let step = 1; step <= 8; step++) {
                await touch.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x,y:y-step*15,id:1}]});
                await phone.waitForTimeout(16);
            }
            await touch.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
            await phone.waitForTimeout(100);
            assert(await phone.evaluate(() => scrollY) > before + 40,
                'Native touch dragging scrolls the article and the whitespace beside a static expression');
        };
        await touchDrag(phone.locator('.intro'));
        await touchDrag(phone.locator('.expression-example .expression-picture'));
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
        console.log('Article mouse/touch dragging, expression whitespace, image/link/button drag safety, iframe boundaries, all ten diagrams, carousel controls, playback and phone layout passed.');
    } finally {
        await browser?.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => {console.error(error); process.exitCode = 1;});
