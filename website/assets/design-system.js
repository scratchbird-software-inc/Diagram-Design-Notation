// Design-system page: write each colour token's current value next to its swatch, and keep it right when the theme changes.
(() => {
    const fill = () => {
        const style = getComputedStyle(document.documentElement);
        for (const cell of document.querySelectorAll('[data-ds-value]')) cell.textContent = style.getPropertyValue(cell.dataset.dsValue).trim();
    };
    fill();
    new MutationObserver(fill).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
