/* Reuse one integrated player format throughout the site. */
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

    function createPlayer(href, label, {eager = false, name = ''} = {}) {
        const url = new URL(href, document.baseURI);
        const matching = /\/Matching\.html$/.test(url.pathname);
        url.searchParams.set('embed', '1');
        const player = document.createElement('section');
        player.className = 'inline-exercise';
        player.setAttribute('aria-label', label);
        const title = document.createElement('p');
        title.className = 'inline-exercise-title';
        title.textContent = label;
        const frame = document.createElement('iframe');
        frame.title = label;
        frame.name = name;
        frame.loading = eager ? 'eager' : 'lazy';
        frame.dataset.exerciseSrc = url.href;
        frame.style.height = matching ? '440px' : '360px';
        const hint = document.createElement('p');
        hint.className = 'inline-exercise-hint';
        hint.textContent = matching ? 'Choose a matching diagram from each column.'
            : 'Tap an expression you are entering to finish. Click or drag within a finished expression to select. Drag elsewhere, including on the tools, to scroll the page. Use Size above the expression to choose a percentage; oversized parts shrink independently to fit. The toolbar you use stays steady while the expression changes.';
        player.append(title, frame, hint);
        frames.add(frame);
        if (eager || !observer) load(frame);
        else observer.observe(frame);
        return player;
    }

    function mount(target, href, label, options) {
        for (const frame of frames) if (target.contains(frame)) { observer?.unobserve(frame); frames.delete(frame); }
        const player = createPlayer(href, label, options);
        target.replaceChildren(player);
        return player.querySelector('iframe');
    }

    function install(root = document) {
        for (const link of root.querySelectorAll('a[href]')) {
            const url = new URL(link.href, document.baseURI);
            const matching = /\/Matching\.html$/.test(url.pathname);
            if (url.origin !== location.origin || !(/\/exploded-algebra\.html$/.test(url.pathname) || matching) ||
                link.closest('nav') || link.dataset.standalone !== undefined) continue;
            const player = createPlayer(url.href, link.textContent.replace(/↗/g, '').trim());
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
        }
    }
    window.ExplodedAlgebraEmbeds = {mount, install};
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => install(), {once:true});
    else install();
})();
