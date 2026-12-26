// The MeeBuilds mark: an isometric block (three lit faces) with two smaller blocks that snap onto it. Drawn in SVG, animated by CSS.
export const logoSvg = (cls = '') => `<svg class="logo ${cls}" viewBox="0 0 120 120" role="img" aria-label="MeeBuilds">
<defs>
<linearGradient id="lt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3ac"/><stop offset="1" stop-color="#e2ad54"/></linearGradient>
<linearGradient id="ll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79b3b"/><stop offset="1" stop-color="#9a6a1d"/></linearGradient>
<linearGradient id="lr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b97f26"/><stop offset="1" stop-color="#6e4710"/></linearGradient>
</defs>
<g class="blk b1"><path d="M60 22 94 41 60 60 26 41z" fill="url(#lt)"/><path d="M26 41 60 60v38L26 79z" fill="url(#ll)"/><path d="M94 41 60 60v38l34-19z" fill="url(#lr)"/></g>
<g class="blk b2"><path d="M92 8 108 17 92 26 76 17z" fill="url(#lt)"/><path d="M76 17 92 26v16L76 33z" fill="url(#ll)"/><path d="M108 17 92 26v16l16-9z" fill="url(#lr)"/></g>
<g class="blk b3"><path d="M24 78 38 86 24 94 10 86z" fill="url(#lt)"/><path d="M10 86 24 94v14L10 100z" fill="url(#ll)"/><path d="M38 86 24 94v14l14-8z" fill="url(#lr)"/></g>
</svg>`
