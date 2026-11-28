// Motion for the /alt/0/ preview of the live page. Content is complete without
// this script; it only adds starting states once it knows it can finish them.
(function () {
    var root = document.documentElement;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- Theme: a circle of the new theme grows from the button ---------- */

    var button = document.getElementById('theme-toggle');
    var themeColor = document.querySelector('meta[name="theme-color"]');
    var pending = null;

    function isDark() { return root.dataset.theme === 'dark'; }
    function sync() {
        var dark = isDark();
        button.setAttribute('aria-label', dark ? 'Use the light theme' : 'Use the dark theme');
        if (themeColor) themeColor.content = dark ? '#191613' : '#fbf7ee';
    }
    button.addEventListener('click', function () {
        // A view transition applies the change a frame later, so a quick second
        // click flips the pending theme, not the one still on screen.
        var current = pending || (isDark() ? 'dark' : 'light');
        var next = current === 'dark' ? 'light' : 'dark';
        pending = next;
        function apply() {
            root.classList.add('theme-swapping');
            requestAnimationFrame(function () {
                requestAnimationFrame(function () { root.classList.remove('theme-swapping'); });
            });
            if (next === 'dark') { root.dataset.theme = 'dark'; } else { delete root.dataset.theme; }
            if (pending === next) pending = null;
            try { localStorage.setItem('theme', next); } catch (e) {}
            sync();
        }
        if (!document.startViewTransition || still.matches) { apply(); return; }
        var r = button.getBoundingClientRect();
        var x = r.left + r.width / 2, y = r.top + r.height / 2;
        var reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(apply).ready.then(function () {
            root.animate(
                { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + reach + 'px at ' + x + 'px ' + y + 'px)'] },
                { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
            );
        }, function () {});
    });
    sync();

    if (still.matches || !Element.prototype.animate) return;

    /* ---------- Hero: the full stop falls and squashes on landing ---------- */

    var dot = document.querySelector('.hero h1 .dot');
    if (dot) {
        var frames = [], n = 60, fall = 0.36;
        for (var i = 0; i <= n; i++) {
            var u = i / n, y = 0, sx = 1, sy = 1;
            if (u < fall) {
                // Gravity: slow at the top, fastest at the floor, stretched as it drops.
                var k = u / fall;
                y = -1.5 * (1 - k * k);
                sy = 1 + 0.28 * k * k;
                sx = 1 - 0.14 * k * k;
            } else {
                // Damped squash on impact (the motion reel's SQUASH).
                var s = (u - fall) * 1.25;
                var d = Math.exp(-6.5 * s) * Math.cos(17 * s);
                sy = 1 - 0.42 * d;
                sx = 1 + 0.3 * d;
            }
            frames.push({
                offset: u,
                opacity: u < 0.06 ? u / 0.06 : 1,
                transform: 'translateY(' + y.toFixed(3) + 'em) scale(' + sx.toFixed(3) + ', ' + sy.toFixed(3) + ')'
            });
        }
        dot.animate(frames, { duration: 1250, delay: 640, easing: 'linear', fill: 'backwards' });
    }

    /* ---------- Hero: the fact tiles pop in on a damped spring ---------- */

    function spring(t, zeta, omega) {
        var wd = omega * Math.sqrt(1 - zeta * zeta);
        return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
    }
    root.classList.add('motion-ready');
    Array.prototype.forEach.call(document.querySelectorAll('.hero .fact'), function (fact, idx) {
        var fr = [];
        for (var j = 0; j <= 40; j++) {
            var v = spring((j / 40) * 1.0, 0.72, 15);
            fr.push({
                offset: j / 40,
                opacity: Math.min(1, j / 5),
                transform: 'translateY(' + ((1 - v) * 20).toFixed(2) + 'px) scale(' + (0.86 + 0.14 * v).toFixed(4) + ')'
            });
        }
        fact.style.transformOrigin = '50% 100%';
        fact.animate(fr, { duration: 1000, delay: 820 + idx * 85, easing: 'linear', fill: 'backwards' });
    });

    /* ---------- Project blocks: give every piece its cue, then play on sight ---------- */

    function cue(el, ms, extra) {
        el.style.setProperty('--d', Math.round(ms) + 'ms');
        if (extra) for (var key in extra) el.style.setProperty(key, extra[key]);
    }
    function pairs(group) {
        // rect then text, repeated
        var kids = Array.prototype.slice.call(group.children), out = [];
        for (var i = 0; i < kids.length; i += 2) out.push([kids[i], kids[i + 1]]);
        return out;
    }

    Array.prototype.forEach.call(document.querySelectorAll('.visual .flow'), function (flow) {
        var ins = 0, outs = 0;
        pairs(flow.querySelector('.flow-node')).forEach(function (pr) {
            var isIn = +pr[0].getAttribute('x') < 200;
            var ms = isIn ? 80 + 90 * ins++ : 960 + 90 * outs++;
            pr.forEach(function (el) { if (el) cue(el, ms, { '--dx': isIn ? '-26px' : '26px' }); });
        });
        Array.prototype.forEach.call(flow.querySelectorAll('.flow-lines path'), function (p, i) {
            p.setAttribute('pathLength', '1');
            cue(p, i < 3 ? 300 + i * 70 : 820 + (i - 3) * 70);
        });
        Array.prototype.forEach.call(flow.querySelectorAll('.flow-core rect, .flow-core text'), function (el) { cue(el, 620); });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.visual .chart'), function (chart) {
        var q = function (s) { return Array.prototype.slice.call(chart.querySelectorAll(s)); };
        q('.chart-title').forEach(function (el) { cue(el, 0); });
        q('.chart-grid line').forEach(function (el, i) { cue(el, 60 + i * 80); });
        q('.chart-axis text').forEach(function (el) { cue(el, 320); });
        q('.chart-line-base').forEach(function (el) { cue(el, 500); });
        q('.chart-line-main').forEach(function (el) { el.setAttribute('pathLength', '1'); cue(el, 850); });
        q('.chart-dots-base circle').forEach(function (el) { cue(el, 500 + ((+el.getAttribute('cx') - 60) / 540) * 900); });
        q('.chart-dots-main circle').forEach(function (el) { cue(el, 850 + ((+el.getAttribute('cx') - 100) / 440) * 1000); });
        q('.chart-label-base').forEach(function (el) { cue(el, 1350); });
        q('.chart-label-main').forEach(function (el) { cue(el, 1850); });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.visual .bitboard'), function (board) {
        var q = function (s) { return Array.prototype.slice.call(board.querySelectorAll(s)); };
        // The include draws the hit squares and the knight in place of board
        // squares. Put a plain square under each, so the board is whole while
        // they are still on their way in. At rest they are covered exactly.
        q('.bb-hit, .bb-knight').forEach(function (piece) {
            var sq = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            ['x', 'y', 'width', 'height'].forEach(function (a) { sq.setAttribute(a, piece.getAttribute(a)); });
            sq.setAttribute('class', piece.classList.contains('bb-knight') ? 'bb-dark' : 'bb-light');
            piece.parentNode.insertBefore(sq, piece);
        });
        // The board fills in along its diagonals from a8.
        q('.bb-light, .bb-dark').forEach(function (el) {
            var row = (+el.getAttribute('y') - 20) / 50, col = (+el.getAttribute('x') - 40) / 50;
            cue(el, 40 + (row + col) * 24);
        });
        q('.bb-axis').forEach(function (el) { cue(el, 360); });
        q('.bb-knight, .bb-piece').forEach(function (el) { cue(el, 480); });
        // Its eight squares light clockwise from twelve o'clock: stagger by position.
        var knight = board.querySelector('.bb-knight');
        var kx = +knight.getAttribute('x'), ky = +knight.getAttribute('y');
        q('.bb-hit').map(function (rect) {
            var a = Math.atan2(+rect.getAttribute('x') - kx, ky - +rect.getAttribute('y'));
            return { rect: rect, a: a < 0 ? a + 2 * Math.PI : a };
        }).sort(function (p, r) { return p.a - r.a; }).forEach(function (p, i) {
            cue(p.rect, 940 + i * 85);
            var bit = p.rect.nextElementSibling;
            if (bit && bit.classList.contains('bb-bit')) cue(bit, 940 + i * 85);
        });
        q('.bb-hex').forEach(function (el) { cue(el, 1490); });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.visual-photo img'), function (img) {
        img.addEventListener('transitionend', function (e) {
            if (e.propertyName === 'transform') img.closest('.visual').classList.add('is-done');
        });
    });

    var blocks = document.querySelectorAll('.visual');
    if (!('IntersectionObserver' in window)) {
        Array.prototype.forEach.call(blocks, function (b) { b.classList.add('is-in'); });
    } else {
        var seen = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    seen.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });
        Array.prototype.forEach.call(blocks, function (b) { seen.observe(b); });
    }

    /* ---------- Projects stack like a deck on desktop ----------
       Each project screen pins while the next slides over it; the one beneath
       recedes. Only where every project fits in one screen, so nothing is
       ever pinned out of reach. */

    var projects = Array.prototype.slice.call(document.querySelectorAll('.project'));
    var wide = window.matchMedia('(min-width: 1000px) and (min-height: 700px)');
    var ticking = false;

    function setupStack() {
        root.classList.remove('stacking');
        var fits = !still.matches && wide.matches && projects.every(function (p) { return p.offsetHeight <= window.innerHeight + 1; });
        root.classList.toggle('stacking', fits);
        update();
    }
    function update() {
        ticking = false;
        if (!root.classList.contains('stacking')) return;
        var h = window.innerHeight;
        projects.forEach(function (p) {
            var top = p.getBoundingClientRect().top;
            var next = p.nextElementSibling;
            var cover = next ? Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / h)) : 0;
            var arrive = Math.min(1, Math.max(0, 1 - top / h));
            p.style.setProperty('--cover', cover.toFixed(4));
            p.style.setProperty('--arrive', arrive.toFixed(4));
        });
    }
    window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', setupStack);
    // A script-driven effect must follow the preference if it changes mid-visit.
    still.addEventListener('change', function () {
        if (still.matches) {
            root.classList.remove('stacking', 'motion-ready');
        } else {
            setupStack();
        }
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setupStack);
    setupStack();
})();
