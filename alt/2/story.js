// Gives the bitboard in the NICE row its running order: the board fills along
// its diagonals, the knight lands, its eight squares light clockwise, then the
// number sets. The CSS plays it each time the row opens, under one second.
(function () {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    function all(scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); }
    function cue(el, ms) { el.style.setProperty('--d', Math.round(ms) + 'ms'); }
    if (still.matches) return;

    all(document, '.entry .bitboard').forEach(function (board) {
        // The include draws the hits and the knight in place of board squares;
        // a plain square under each keeps the board whole while they arrive.
        all(board, '.bb-hit, .bb-knight').forEach(function (piece) {
            var sq = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            ['x', 'y', 'width', 'height'].forEach(function (a) { sq.setAttribute(a, piece.getAttribute(a)); });
            sq.setAttribute('class', piece.classList.contains('bb-knight') ? 'bb-dark' : 'bb-light');
            piece.parentNode.insertBefore(sq, piece);
        });
        all(board, '.bb-light, .bb-dark').forEach(function (el) {
            var row = (+el.getAttribute('y') - 20) / 50, col = (+el.getAttribute('x') - 40) / 50;
            cue(el, (row + col) * 12);
        });
        var knight = board.querySelector('.bb-knight');
        var kx = +knight.getAttribute('x'), ky = +knight.getAttribute('y');
        all(board, '.bb-hit').map(function (rect) {
            var a = Math.atan2(+rect.getAttribute('x') - kx, ky - +rect.getAttribute('y'));
            return { rect: rect, a: a < 0 ? a + 2 * Math.PI : a };
        }).sort(function (p, q) { return p.a - q.a; }).forEach(function (p, i) {
            cue(p.rect, 330 + i * 45);
            var bit = p.rect.nextElementSibling;
            if (bit && bit.classList.contains('bb-bit')) cue(bit, 330 + i * 45);
        });
        board.classList.add('is-cued');
    });
})();
