/* Tiles as tall as their pictures, and wide pictures in wide tiles. Used by the gallery and the home page.
   A grid with class "gallery-grid" and the attribute data-fit is fitted when the page loads; gallery.js hands over the grids it
   draws with window.DDN_FIT_GRID. Without script a grid is a plain set of equal single-column tiles. */
(() => {
    'use strict';
    const ratios = window.DDN_GALLERY_RATIOS || {};
    // Wide pictures get wide tiles: a picture at least WIDE_RATIO times wider than it is tall spans two columns, and at least
    // BANNER_RATIO spans three (never more columns than fit: two on a tablet, one on a phone). Change the numbers here.
    const WIDE_RATIO = 2.4, BANNER_RATIO = 3.4, MAX_COLUMNS = 3, MIN_TILE = 280, COLUMN_GAP = 16, ROW_UNIT = 8, TILE_MARGIN = 16;
    const columnsFor = width => Math.max(1, Math.min(MAX_COLUMNS, Math.floor((width + COLUMN_GAP) / (MIN_TILE + COLUMN_GAP))));
    const spanFor = (ratio, columns) => Math.min(columns, ratio >= BANNER_RATIO ? 3 : ratio >= WIDE_RATIO ? 2 : 1);
    const fitted = new Set();
    let fitQueued = false;
    function fitGrid(grid) {
        const columns = columnsFor(grid.clientWidth);
        grid.style.setProperty('--cols', String(columns));
        grid.classList.add('fitted');
        const cards = [...grid.children];
        for (const card of cards) card.style.gridColumn = 'span ' + spanFor(card.dataset.ratio ? Number(card.dataset.ratio) : 0, columns);
        const heights = cards.map(card => card.getBoundingClientRect().height);
        cards.forEach((card, index) => { card.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((heights[index] + TILE_MARGIN) / ROW_UNIT)); });
    }
    function fitAll() {
        fitQueued = false;
        for (const grid of fitted) { if (!grid.isConnected) { fitted.delete(grid); continue; } fitGrid(grid); }
    }
    function queueFit() { if (!fitQueued) { fitQueued = true; requestAnimationFrame(fitAll); } }
    const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(queueFit) : undefined;
    /** Take a grid of cards under the fitting rules and keep it fitted as widths, pictures and texts change. */
    function fit(grid) {
        fitted.add(grid);
        watcher?.observe(grid);
        grid.addEventListener('load', event => {
            const img = event.target;
            const card = img.closest('.gallery-card');
            if (card && !card.dataset.ratio && img.naturalWidth) { card.dataset.ratio = String(img.naturalWidth / img.naturalHeight); }
            queueFit();
        }, true);
        for (const card of grid.children) watcher?.observe(card);
        fitGrid(grid);
    }
    window.addEventListener('resize', queueFit);
    document.fonts?.ready.then(queueFit);
    window.DDN_FIT_GRID = fit;
    window.DDN_GALLERY_ASPECT = (item, figure, img) => { const ratio = ratios[item.svg]; if (ratio) { figure.dataset.ratio = String(ratio); img.style.aspectRatio = String(ratio); } };
    for (const grid of document.querySelectorAll('.gallery-grid[data-fit]')) fit(grid);
})();
