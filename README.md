# Liquid Glass Web

A dependency-free design framework for transparent panes, magnifying controls, and a shared liquid lens that pours between actions. It is the reusable extraction of the optical system built for [pabiekun.com](https://pabiekun.com).

- Real translucent surfaces: the page behind them stays the source of colour.
- Actual content magnification inside buttons, not a decorative hover gradient.
- One shared lens can morph between every action in a header or toolbar.
- One delegated pointer pipeline, no animation loop while idle.
- Light, dark, keyboard, touch, reduced-motion, reduced-transparency, and forced-colour support.
- ESM and plain `<script>` builds. Zero runtime dependencies.

## 60-second start

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/toluwlase/liquid-glass-web@v0.1.0/dist/liquid-glass.css"
>

<nav data-lg-surface="panel" data-lg-group>
  <a href="/" data-lg-action>Home</a>
  <a href="/archive" data-lg-action>Archive</a>
  <button data-lg-action>Subscribe</button>
</nav>

<section data-lg-surface="panel">
  <h1>The pane is genuinely transparent.</h1>
  <p>Move the background and the colour behind this pane moves with it.</p>
</section>

<script
  defer
  data-auto
  src="https://cdn.jsdelivr.net/gh/toluwlase/liquid-glass-web@v0.1.0/dist/liquid-glass.js"
></script>
```

The `data-auto` build finds the framework attributes, installs one event pipeline, and observes content added later.

## Install from GitHub

```bash
npm install github:toluwlase/liquid-glass-web#v0.1.0
```

```js
import { createLiquidGlass } from "liquid-glass-web";
import "liquid-glass-web/styles";

const glass = createLiquidGlass({
  theme: "auto",
  magnification: 1.09
});
```

## The primitives

```html
<article data-lg-surface="panel">Transparent pane</article>
<button data-lg-action>Magnifying action</button>
<input data-lg-surface="field" placeholder="Optical field">
<span data-lg-surface="badge">12 essays</span>

<div data-lg-group>
  <button data-lg-action>One</button>
  <button data-lg-action>Two</button>
  <button data-lg-action>Three</button>
</div>

<aside data-lg-surface="panel" data-lg-shimmer>
  A subtle chromatic highlight revolves around this single edge.
</aside>
```

`data-lg-action` automatically receives the control surface. Inside `data-lg-group`, one lens changes position, size, radius, and magnified content as the pointer travels. Outside a group, each action receives a local magnifying lens.

## Use your existing classes

You do not have to rewrite markup. Point the controller at the selectors already used by a site:

```js
createLiquidGlass({
  surfaceSelector: ".card, .site-header, .search-shell",
  actionSelector: "button, .button, .nav-link",
  groupSelector: ".site-nav, .button-row"
});
```

## API

```js
const glass = createLiquidGlass(options);

glass.refresh(container); // decorate newly-rendered UI immediately
glass.setTheme("dark");   // "light", "dark", or "auto"
glass.pause();             // stop pointer work without removing styles
glass.resume();
glass.destroy();           // remove generated lenses and listeners
```

See [API.md](docs/API.md) for every option and [RECIPES.md](docs/RECIPES.md) for navigation, cards, forms, React, Vue, and no-framework examples.

## What “magnification” means here

The framework magnifies the visible content of controls inside a clipped optical lens. Panels use native transparent backdrop sampling. Browsers do not expose a stable, cross-browser API for capturing and geometrically distorting arbitrary DOM behind an element, so Liquid Glass Web does not depend on experimental Chrome flags or pretend that blur is refraction. If a browser lacks backdrop filters, the single-edge optical material remains usable and transparent with a simpler fallback.

## Performance model

- Pointer movement is delegated once and committed through `requestAnimationFrame`.
- Group geometry is measured only when the active target changes or resizes.
- Lenses are suppressed during scrolling to prevent edge flicker.
- Off-screen shimmer pauses through `IntersectionObserver`.
- Mutation work is batched; hidden tabs pause automatically.
- The framework has no continuous JavaScript animation loop.

## Browser and accessibility policy

The enhanced material targets current Safari, Chrome, Edge, and Firefox. Older browsers receive the transparent single-edge fallback. Keyboard focus uses the same lens path as hover; touch retains pressed feedback; reduced-motion stops lens travel and edge rotation; reduced-transparency increases contrast; forced-colour mode uses system colours.

Liquid Glass Web is an independent open-source project inspired by optical interface materials. It is not affiliated with or endorsed by Apple Inc.

## Development

```bash
npm install
npm test
```

Open `demo/index.html` through any local static server after `npm run build`.

MIT licensed.
