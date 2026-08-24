# API

## `createLiquidGlass(options?)`

Mounts the framework and returns a `LiquidGlassController`.

| Option | Default | Purpose |
| --- | --- | --- |
| `root` | `document` | Document or element to own the framework. |
| `surfaceSelector` | `[data-lg-surface]` | Elements decorated as panes, controls, fields, or badges. |
| `actionSelector` | `[data-lg-action]` | Interactive elements that receive magnification. |
| `groupSelector` | `[data-lg-group]` | Containers whose actions share one travelling lens. |
| `theme` | `auto` | `auto`, `light`, or `dark`. |
| `magnification` | `1.075` | Content scale inside a lens, clamped to `1`–`1.3`. |
| `lensDurationMs` | `320` | Shared-lens travel time, clamped to `80`–`1000`. |
| `pointerFrameMs` | `16` | Minimum time between pointer visual updates. |
| `scrollSettleMs` | `110` | Delay before lenses can reappear after scrolling. |
| `observe` | `true` | Decorate dynamically-added matching nodes. |
| `localLenses` | `true` | Create a lens for actions outside groups. |
| `sharedLenses` | `true` | Create a morphing lens in each group. |

## Controller methods

### `refresh(scope?)`

Decorates matching elements inside `scope`. Mutation observation already covers normal DOM additions; call this after a framework render when immediate decoration matters.

### `setTheme(theme)`

Switches to `light`, `dark`, or `auto` and returns the controller.

### `pause()` / `resume()`

Suspends or resumes pointer work. Hidden documents pause automatically.

### `destroy()`

Disconnects observers and listeners, removes generated lenses, and removes framework classes. Your own attributes and content remain intact.

## Events

The owning document dispatches:

- `liquidglass:ready` with `{ controller }`.
- `liquidglass:refresh` with `{ scope }`.

## CSS variables

Set these on `:root`, a framework root, or a single surface:

```css
:root {
  --lg-magnification: 1.09;
  --lg-radius-panel: 32px;
  --lg-radius-control: 999px;
  --lg-blur-panel: 18px;
  --lg-blur-control: 11px;
  --lg-saturation: 1.24;
  --lg-edge-cool: rgba(77, 181, 255, 0.34);
  --lg-edge-violet: rgba(161, 112, 255, 0.22);
}
```

The JS options are authoritative for magnification and lens timing after mount.

## Surface values

- `panel`: larger transparent pane.
- `control`: centred button/pill material.
- `field`: input/search material without forced padding.
- `badge`: compact centred count or status material.

Unknown values resolve to `panel`.
