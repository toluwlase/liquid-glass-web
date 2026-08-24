# Recipes

## Navigation lens

```html
<header data-lg-surface="panel">
  <nav data-lg-group aria-label="Primary">
    <a data-lg-action href="/">Home</a>
    <a data-lg-action href="/archive">Archive</a>
    <a data-lg-action href="/topics">Topics</a>
  </nav>
</header>
```

One generated lens morphs between the links. The links remain the only interactive elements and preserve their semantics.

## A standalone call to action

```html
<a class="my-existing-button" data-lg-action href="/newsletter">Subscribe</a>
```

Outside a group, the framework overlays a local lens containing a magnified copy of the action’s visible children.

## Transparent statistics with an orbiting glimmer

```html
<dl class="stats" data-lg-surface="panel" data-lg-shimmer>
  <div><dt>Total pieces</dt><dd>199</dd></div>
  <div><dt>Long essays</dt><dd>117</dd></div>
</dl>
```

## Existing application selectors

```js
createLiquidGlass({
  surfaceSelector: ".panel, .card, .modal, .toolbar",
  actionSelector: "button:not(.danger), .button, .toolbar a",
  groupSelector: ".toolbar, .segmented-control"
});
```

Use a narrower selector when a third-party widget manipulates its own children.

## React

```jsx
import { useEffect, useRef } from "react";
import { createLiquidGlass } from "liquid-glass-web";
import "liquid-glass-web/styles";

export function GlassArea({ children }) {
  const root = useRef(null);

  useEffect(() => {
    const glass = createLiquidGlass({ root: root.current });
    return () => glass.destroy();
  }, []);

  return <div ref={root}>{children}</div>;
}
```

## Vue

```js
import { onMounted, onUnmounted, ref } from "vue";
import { createLiquidGlass } from "liquid-glass-web";

const root = ref();
let glass;
onMounted(() => { glass = createLiquidGlass({ root: root.value }); });
onUnmounted(() => glass?.destroy());
```

## Theme switch

```js
let dark = false;
themeButton.addEventListener("click", () => {
  dark = !dark;
  glass.setTheme(dark ? "dark" : "light");
});
```

## Dynamic content

Mutation observation is enabled by default. For deterministic framework renders:

```js
results.replaceChildren(...newCards);
glass.refresh(results);
```

## Performance boundaries

- Keep `data-lg-group` around a coherent toolbar, not an entire document.
- Prefer shimmer on a few high-value summary surfaces.
- Do not attach the panel material to a full-page scrolling container.
- Let the framework handle pointer effects; avoid a second mousemove animation on the same controls.
