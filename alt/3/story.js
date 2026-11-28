// Poster motion beyond the hero: each band's figure plays its own story when
// it comes into view, and on a wide screen the bands stack like posters
// pasted over each other. Nothing is hidden unless this script has run and
// motion is allowed; a mid-visit switch to reduced motion undoes it all.
(function () {
    var root = document.documentElement;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!('IntersectionObserver' in window)) return;

    function cue(el, ms, extra) {
        el.style.setProperty('--d', Math.round(ms) + 'ms');
        if (extra) for (var k in extra) el.style.setProperty(k, extra[k]);
    }
    function all(scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); }

    /* ---------- Figure stories ---------- */

    function prepareStories() {
        // Flow: inputs, lines into the core, the core, lines out, outputs.
        all(document, '.band-visual .flow').forEach(function (flow) {
            var kids = all(flow, '.flow-node > *'), ins = 0, outs = 0;
            for (var i = 0; i < kids.length; i += 2) {
                var isIn = +kids[i].getAttribute('x') < 200;
                var ms = isIn ? 60 + 80 * ins++ : 620 + 80 * outs++;
                cue(kids[i], ms, { '--dx': isIn ? '-18px' : '18px' });
                if (kids[i + 1]) cue(kids[i + 1], ms, { '--dx': isIn ? '-18px' : '18px' });
            }
            all(flow, '.flow-lines path').forEach(function (p, i) {
                p.setAttribute('pathLength', '1');
                cue(p, i < 3 ? 200 + i * 60 : 560 + (i - 3) * 60);
            });
            all(flow, '.flow-core > *').forEach(function (el) { cue(el, 450); });
        });

        // Chart: gridlines, baseline, the AGCRN line, points left to right, the callout.
        all(document, '.band-visual .chart').forEach(function (chart) {
            all(chart, '.chart-title').forEach(function (el) { cue(el, 0); });
            all(chart, '.chart-grid line').forEach(function (el, i) { cue(el, 40 + i * 70); });
            all(chart, '.chart-axis text').forEach(function (el) { cue(el, 240); });
            all(chart, '.chart-line-base').forEach(function (el) { cue(el, 360); });
            all(chart, '.chart-line-main').forEach(function (el) { el.setAttribute('pathLength', '1'); cue(el, 500); });
            all(chart, '.chart-dots-base rect').forEach(function (el) { cue(el, 360 + ((+el.getAttribute('x') - 94) / 440) * 760); });
            all(chart, '.chart-dots-main rect').forEach(function (el) { cue(el, 500 + ((+el.getAttribute('x') - 94) / 440) * 650); });
            all(chart, '.chart-label-base').forEach(function (el) { cue(el, 1100); });
            all(chart, '.chart-callout').forEach(function (el) { cue(el, 1150); });
        });

        // Bitboard: the board fills along its diagonals, the knight lands, its
        // squares light clockwise from twelve o'clock, then the number sets.
        all(document, '.band-visual .bitboard').forEach(function (board) {
            if (!board.dataset.squared) {
                board.dataset.squared = '1';
                all(board, '.bb-hit, .bb-knight').forEach(function (piece) {
                    var sq = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    ['x', 'y', 'width', 'height'].forEach(function (a) { sq.setAttribute(a, piece.getAttribute(a)); });
                    sq.setAttribute('class', piece.classList.contains('bb-knight') ? 'bb-dark' : 'bb-light');
                    piece.parentNode.insertBefore(sq, piece);
                });
            }
            all(board, '.bb-light, .bb-dark').forEach(function (el) {
                var row = (+el.getAttribute('y') - 20) / 50, col = (+el.getAttribute('x') - 40) / 50;
                cue(el, 20 + (row + col) * 12);
            });
            all(board, '.bb-axis').forEach(function (el) { cue(el, 200); });
            all(board, '.bb-knight, .bb-piece').forEach(function (el) { cue(el, 250); });
            var knight = board.querySelector('.bb-knight');
            var kx = +knight.getAttribute('x'), ky = +knight.getAttribute('y');
            all(board, '.bb-hit').map(function (rect) {
                var a = Math.atan2(+rect.getAttribute('x') - kx, ky - +rect.getAttribute('y'));
                return { rect: rect, a: a < 0 ? a + 2 * Math.PI : a };
            }).sort(function (p, q) { return p.a - q.a; }).forEach(function (p, i) {
                cue(p.rect, 520 + i * 50);
                var bit = p.rect.nextElementSibling;
                if (bit && bit.classList.contains('bb-bit')) cue(bit, 520 + i * 50);
            });
            all(board, '.bb-hex').forEach(function (el) { cue(el, 950); });
        });
    }

    // Observe each band, not its visual: the visual starts fully clipped, and
    // IntersectionObserver counts a target's own clip-path, so it would never
    // register as on screen.
    var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                var v = entry.target.querySelector('.band-visual');
                if (v) v.classList.add('is-in');
                seen.unobserve(entry.target);
            }
        });
    }, { threshold: 0, rootMargin: '0px 0px -30% 0px' });

    /* ---------- The deck ---------- */

    var bands = all(document, '.band');
    var wide = window.matchMedia('(min-width: 60em)');
    var ticking = false;

    function measure() {
        // Each band pins by its own height, so a band taller than the window
        // scrolls all the way through before it is held.
        bands.forEach(function (b) { b.style.setProperty('--h', b.offsetHeight + 'px'); });
    }
    function update() {
        ticking = false;
        if (!root.classList.contains('deck')) return;
        bands.forEach(function (b) {
            var next = b.nextElementSibling;
            if (!next || !next.classList.contains('band')) { b.style.setProperty('--cover', '0'); return; }
            var top = b.getBoundingClientRect().top, h = b.offsetHeight;
            var cover = Math.min(1, Math.max(0, 1 - (next.getBoundingClientRect().top - top) / h));
            b.style.setProperty('--cover', cover.toFixed(4));
        });
    }
    function onScroll() {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    function start() {
        prepareStories();
        root.classList.add('story-ready');
        all(document, '.band').forEach(function (b) {
            var v = b.querySelector('.band-visual');
            if (v && !v.classList.contains('is-in')) seen.observe(b);
        });
        setupDeck();
    }
    function stop() {
        root.classList.remove('story-ready', 'deck');
        all(document, '.band').forEach(function (b) {
            var v = b.querySelector('.band-visual');
            if (v) v.classList.add('is-in');
            seen.unobserve(b);
        });
    }
    function setupDeck() {
        var on = !still.matches && wide.matches;
        root.classList.toggle('deck', on);
        if (on) { measure(); update(); }
    }

    // Keep --h true when an image or font lands late.
    if ('ResizeObserver' in window) {
        new ResizeObserver(function () { if (root.classList.contains('deck')) { measure(); update(); } })
            .observe(document.querySelector('.section-work') || document.body);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { if (!still.matches) setupDeck(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!still.matches) setupDeck(); });
    still.addEventListener('change', function () { if (still.matches) { stop(); } else { start(); } });
    if (!still.matches) start();
})();
