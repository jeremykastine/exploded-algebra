/* Turn exercise references in writing pages into independent inline players. */
(() => {
    const frames = new Set();
    window.addEventListener('message', event => {
        if (event.data?.type !== 'exploded-algebra:embed-height' || !Number.isFinite(event.data.height)) return;
        for (const frame of frames) {
            if (event.source === frame.contentWindow && event.origin === new URL(frame.dataset.exerciseSrc).origin) {
                frame.style.height = `${Math.max(120, Math.min(10000, event.data.height))}px`;
                break;
            }
        }
    });
    const load = frame => { if (!frame.hasAttribute('src')) frame.src = frame.dataset.exerciseSrc; };
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) { load(entry.target); observer.unobserve(entry.target); }
    }, {rootMargin:'240px'}) : null;

    function install(root = document) {
        for (const link of root.querySelectorAll('a[href]')) {
            const url = new URL(link.href, document.baseURI);
            const matching = /\/Matching\.html$/.test(url.pathname);
            if (url.origin !== location.origin || !(/\/exploded-algebra\.html$/.test(url.pathname) || matching) ||
                link.closest('nav') || link.dataset.standalone !== undefined) continue;
            url.searchParams.set('embed', '1');
            const label = link.textContent.replace(/↗/g, '').trim();
            const player = document.createElement('section');
            player.className = 'inline-exercise';
            player.setAttribute('aria-label', label);
            const title = document.createElement('p');
            title.className = 'inline-exercise-title';
            title.textContent = label;
            const frame = document.createElement('iframe');
            frame.title = label;
            frame.loading = 'lazy';
            frame.dataset.exerciseSrc = url.href;
            frame.style.height = matching ? '440px' : '360px';
            const hint = document.createElement('p');
            hint.className = 'inline-exercise-hint';
            hint.textContent = matching ? 'Choose a matching diagram from each column.'
                : 'Click or drag within the expression to select. Drag elsewhere, including on the tools, to scroll the page. Use the toolbar’s side handles to resize or shift it. Set the expression size with Zoom in the menu.';
            player.append(title, frame, hint);
            const dream = link.closest('.dream');
            const faq = link.closest('.faq-answer');
            if (dream) {
                const target = dream.querySelector('.dream-player');
                target.hidden = false;
                target.replaceChildren(player);
                dream.querySelector('.dream-actions')?.remove();
            } else if (faq) {
                faq.appendChild(player);
                link.remove();
            } else if (link.parentElement.tagName === 'P' && link.parentElement.textContent.trim() === link.textContent.trim()) {
                link.parentElement.replaceWith(player);
            } else link.replaceWith(player);
            frames.add(frame);
            if (observer) observer.observe(frame);
            else load(frame);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => install(), {once:true});
    else install();
})();
