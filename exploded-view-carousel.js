(() => {
    document.querySelectorAll('[data-exploded-carousel]').forEach(carousel => {
        const track = carousel.querySelector('[data-carousel-track]');
        const slides = Array.from(track.querySelectorAll('figure'));
        if (slides.length < 2) return;
        const controls = carousel.querySelector('[data-carousel-controls]');
        const position = carousel.querySelector('[data-carousel-position]');
        const pickers = Array.from(carousel.querySelectorAll('[data-carousel-slide]'));
        let current = 0;
        let scrollTimer;

        function updatePosition() {
            position.textContent = `${current + 1} of ${slides.length}`;
            pickers.forEach((button, index) => button.setAttribute('aria-current', String(index === current)));
        }

        function showSlide(index, animate = true) {
            clearTimeout(scrollTimer);
            current = (index + slides.length) % slides.length;
            updatePosition();
            track.scrollTo({
                left: slides[current].offsetLeft - slides[0].offsetLeft,
                behavior: animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'
            });
        }

        function syncScrolledSlide() {
            let distance = Infinity;
            slides.forEach((slide, index) => {
                const gap = Math.abs(slide.offsetLeft - slides[0].offsetLeft - track.scrollLeft);
                if (gap < distance) { distance = gap; current = index; }
            });
            updatePosition();
        }

        carousel.querySelector('[data-carousel-previous]').addEventListener('click', () => showSlide(current - 1));
        carousel.querySelector('[data-carousel-next]').addEventListener('click', () => showSlide(current + 1));
        pickers.forEach(button => button.addEventListener('click', () => showSlide(Number(button.dataset.carouselSlide))));
        track.addEventListener('keydown', event => {
            if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const index = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 }[event.key];
            if (index === undefined) return;
            event.preventDefault();
            showSlide(index);
        });
        track.addEventListener('scroll', () => {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(syncScrolledSlide, 120);
        }, { passive: true });
        window.addEventListener('resize', () => showSlide(current, false));
        controls.hidden = false;
        carousel.classList.add('carousel-ready');
        syncScrolledSlide();
    });
})();
