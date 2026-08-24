/*! Liquid Glass Web v0.1.0 | MIT License | github.com/toluwlase/liquid-glass-web */
(function (global) {
  "use strict";
const VERSION = "0.1.0";

const DEFAULTS = Object.freeze({
  root: null,
  surfaceSelector: "[data-lg-surface]",
  actionSelector: "[data-lg-action]",
  groupSelector: "[data-lg-group]",
  observe: true,
  localLenses: true,
  sharedLenses: true,
  theme: "auto",
  magnification: 1.075,
  pointerFrameMs: 16,
  scrollSettleMs: 110,
  lensDurationMs: 320
});

function finiteNumber(value, fallback, minimum, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(maximum, Math.max(minimum, number));
}

function selector(value, fallback) {
  const result = String(value || "").trim();
  return result || fallback;
}

function normalizeOptions(input = {}) {
  const theme = ["auto", "light", "dark"].includes(input.theme) ? input.theme : DEFAULTS.theme;
  return {
    ...DEFAULTS,
    ...input,
    root: input.root || DEFAULTS.root,
    surfaceSelector: selector(input.surfaceSelector, DEFAULTS.surfaceSelector),
    actionSelector: selector(input.actionSelector, DEFAULTS.actionSelector),
    groupSelector: selector(input.groupSelector, DEFAULTS.groupSelector),
    observe: input.observe !== false,
    localLenses: input.localLenses !== false,
    sharedLenses: input.sharedLenses !== false,
    theme,
    magnification: finiteNumber(input.magnification, DEFAULTS.magnification, 1, 1.3),
    pointerFrameMs: finiteNumber(input.pointerFrameMs, DEFAULTS.pointerFrameMs, 8, 64),
    scrollSettleMs: finiteNumber(input.scrollSettleMs, DEFAULTS.scrollSettleMs, 40, 500),
    lensDurationMs: finiteNumber(input.lensDurationMs, DEFAULTS.lensDurationMs, 80, 1000)
  };
}

function collect(scope, query) {
  if (!scope || typeof scope.querySelectorAll !== "function") return [];
  const matches = Array.from(scope.querySelectorAll(query));
  if (scope.nodeType === 1 && typeof scope.matches === "function" && scope.matches(query)) matches.unshift(scope);
  return matches;
}

function rootElement(root) {
  if (!root) return null;
  if (root.nodeType === 9) return root.documentElement;
  return root;
}

function ownerDocument(root) {
  if (!root) return null;
  return root.nodeType === 9 ? root : root.ownerDocument;
}

function stripInteractiveAttributes(node) {
  if (!node || node.nodeType !== 1) return;
  node.removeAttribute("id");
  node.removeAttribute("name");
  node.removeAttribute("for");
  node.removeAttribute("autofocus");
  node.setAttribute("tabindex", "-1");
  Array.from(node.attributes).forEach((attribute) => {
    if (attribute.name.startsWith("data-lg-")) node.removeAttribute(attribute.name);
  });
  node.querySelectorAll("*").forEach(stripInteractiveAttributes);
}

function cloneVisualChildren(target, destination) {
  const fragments = Array.from(target.childNodes)
    .filter((node) => !(node.nodeType === 1 && node.classList?.contains("lg-generated-lens")))
    .map((node) => {
      if (node.nodeType !== 3 || !node.textContent.trim()) return node.cloneNode(true);
      const text = target.ownerDocument.createElement("span");
      text.className = "lg-lens-text";
      text.textContent = node.textContent;
      return text;
    });
  destination.replaceChildren(...fragments);
  destination.querySelectorAll("*").forEach(stripInteractiveAttributes);
}

function copyActionTypography(target, copy) {
  const style = target.ownerDocument.defaultView.getComputedStyle(target);
  copy.style.font = style.font;
  copy.style.fontFeatureSettings = style.fontFeatureSettings;
  copy.style.fontVariationSettings = style.fontVariationSettings;
  copy.style.letterSpacing = style.letterSpacing;
  copy.style.textTransform = style.textTransform;
  copy.style.textDecoration = style.textDecoration;
  const transparentColour = style.color === "transparent" || /rgba\([^)]*,\s*0\s*\)$/.test(style.color);
  if (!transparentColour || !copy.style.color) copy.style.color = style.color;
  copy.style.gap = style.gap;
  copy.style.justifyContent = style.justifyContent === "normal" ? "center" : style.justifyContent;
  copy.style.padding = style.padding;
}

class LiquidGlassController {
  constructor(options = {}) {
    this.options = normalizeOptions(options);
    this.root = this.options.root || (typeof document !== "undefined" ? document : null);
    this.document = ownerDocument(this.root);
    this.host = rootElement(this.root);
    this.surfaces = new Set();
    this.groups = new Map();
    this.localLenses = new WeakMap();
    this.activeSurface = null;
    this.activeAction = null;
    this.pendingPointer = null;
    this.pointerFrame = 0;
    this.lastPointerFrameAt = 0;
    this.layoutFrame = 0;
    this.scrollTimer = 0;
    this.mutationFrame = 0;
    this.pendingScopes = new Set();
    this.paused = false;
    this.mounted = false;
    this.abortController = null;
    this.cleanupCallbacks = [];
    this.reducedMotionQuery = null;
    this.reducedTransparencyQuery = null;
    this.darkQuery = null;
    this.intersectionObserver = null;
    this.resizeObserver = null;
    this.mutationObserver = null;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerOver = this.handlePointerOver.bind(this);
    this.handlePointerOut = this.handlePointerOut.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleFocusIn = this.handleFocusIn.bind(this);
    this.handleFocusOut = this.handleFocusOut.bind(this);
    this.handleScroll = this.handleScroll.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
  }

  mount() {
    if (this.mounted || !this.root || !this.document || !this.host) return this;
    this.mounted = true;
    this.abortController = new AbortController();
    this.host.classList.add("lg-root");
    this.host.style.setProperty("--lg-magnification", String(this.options.magnification));
    this.host.style.setProperty("--lg-lens-duration", `${this.options.lensDurationMs}ms`);
    this.bindPreferences();
    this.applyTheme();
    this.bindEvents();
    this.bindObservers();
    this.refresh(this.root);
    this.document.dispatchEvent(new CustomEvent("liquidglass:ready", { detail: { controller: this } }));
    return this;
  }

  bindPreferences() {
    const view = this.document.defaultView;
    if (!view?.matchMedia) return;
    this.reducedMotionQuery = view.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedTransparencyQuery = view.matchMedia("(prefers-reduced-transparency: reduce)");
    this.darkQuery = view.matchMedia("(prefers-color-scheme: dark)");
    const onPreferenceChange = () => {
      this.host.classList.toggle("lg-reduce-motion", Boolean(this.reducedMotionQuery?.matches));
      this.host.classList.toggle("lg-reduce-transparency", Boolean(this.reducedTransparencyQuery?.matches));
      this.applyTheme();
    };
    [this.reducedMotionQuery, this.reducedTransparencyQuery, this.darkQuery].forEach((query) => {
      if (!query?.addEventListener) return;
      query.addEventListener("change", onPreferenceChange);
      this.cleanupCallbacks.push(() => query.removeEventListener("change", onPreferenceChange));
    });
    onPreferenceChange();
  }

  bindEvents() {
    const target = this.root.nodeType === 9 ? this.document : this.root;
    const signal = this.abortController.signal;
    target.addEventListener("pointermove", this.handlePointerMove, { passive: true, signal });
    target.addEventListener("pointerover", this.handlePointerOver, { passive: true, signal });
    target.addEventListener("pointerout", this.handlePointerOut, { passive: true, signal });
    target.addEventListener("pointerdown", this.handlePointerDown, { passive: true, signal });
    target.addEventListener("pointerup", this.handlePointerUp, { passive: true, signal });
    target.addEventListener("pointercancel", this.handlePointerUp, { passive: true, signal });
    target.addEventListener("focusin", this.handleFocusIn, { signal });
    target.addEventListener("focusout", this.handleFocusOut, { signal });
    this.document.defaultView.addEventListener("scroll", this.handleScroll, { passive: true, signal });
    this.document.defaultView.addEventListener("resize", this.handleResize, { passive: true, signal });
    this.document.addEventListener("visibilitychange", this.handleVisibility, { signal });
  }

  bindObservers() {
    const view = this.document.defaultView;
    if ("IntersectionObserver" in view) {
      this.intersectionObserver = new view.IntersectionObserver((entries) => {
        entries.forEach((entry) => entry.target.classList.toggle("lg-offscreen", !entry.isIntersecting));
      }, { rootMargin: "160px" });
    }
    if ("ResizeObserver" in view) {
      this.resizeObserver = new view.ResizeObserver(() => this.queueLayout());
    }
    if (this.options.observe && "MutationObserver" in view) {
      this.mutationObserver = new view.MutationObserver((records) => {
        records.forEach((record) => {
          if (record.target.nodeType === 1 && record.target.closest?.(".lg-generated-lens")) return;
          record.addedNodes.forEach((node) => {
            if (node.nodeType === 1 && !node.closest?.(".lg-generated-lens")) this.pendingScopes.add(node);
          });
        });
        if (!this.pendingScopes.size || this.mutationFrame) return;
        this.mutationFrame = view.requestAnimationFrame(() => {
          this.mutationFrame = 0;
          this.pendingScopes.forEach((scope) => this.refresh(scope));
          this.pendingScopes.clear();
          this.prune();
        });
      });
      this.mutationObserver.observe(this.root.nodeType === 9 ? this.document.body : this.root, { childList: true, subtree: true });
    }
  }

  refresh(scope = this.root) {
    if (!this.mounted || !scope) return this;
    collect(scope, this.options.surfaceSelector).forEach((element) => this.decorateSurface(element));
    collect(scope, this.options.groupSelector).forEach((element) => this.decorateGroup(element));
    collect(scope, this.options.actionSelector).forEach((element) => this.decorateAction(element));
    this.document.dispatchEvent(new CustomEvent("liquidglass:refresh", { detail: { scope } }));
    return this;
  }

  decorateSurface(element) {
    if (element.closest(".lg-generated-lens")) return;
    const kind = String(element.getAttribute("data-lg-surface") || "panel").toLowerCase();
    const resolvedKind = ["panel", "control", "field", "badge"].includes(kind) ? kind : "panel";
    element.classList.add("lg-surface", `lg-${resolvedKind}`);
    if (element.hasAttribute("data-lg-shimmer")) element.classList.add("lg-shimmer");
    if (!this.surfaces.has(element)) {
      this.surfaces.add(element);
      this.intersectionObserver?.observe(element);
    }
  }

  decorateAction(element) {
    if (element.closest(".lg-generated-lens")) return;
    element.classList.add("lg-action");
    if (!element.hasAttribute("data-lg-surface")) {
      element.setAttribute("data-lg-surface", "control");
      this.decorateSurface(element);
    }
    const group = element.closest(this.options.groupSelector);
    if (group && this.options.sharedLenses) {
      this.decorateGroup(group);
      this.groups.get(group)?.actions.add(element);
      return;
    }
    if (this.options.localLenses) this.ensureLocalLens(element);
  }

  decorateGroup(group) {
    if (group.closest(".lg-generated-lens") || this.groups.has(group)) return;
    const lens = this.document.createElement("span");
    const copy = this.document.createElement("span");
    lens.className = "lg-shared-lens lg-generated-lens";
    copy.className = "lg-shared-lens-copy";
    lens.setAttribute("aria-hidden", "true");
    lens.append(copy);
    group.classList.add("lg-group");
    group.append(lens);
    const state = { lens, copy, actions: new Set(), current: null, hideTimer: 0 };
    this.groups.set(group, state);
    collect(group, this.options.actionSelector).forEach((action) => state.actions.add(action));
    this.resizeObserver?.observe(group);
  }

  ensureLocalLens(action) {
    if (this.localLenses.has(action)) return this.localLenses.get(action);
    const lens = this.document.createElement("span");
    const copy = this.document.createElement("span");
    lens.className = "lg-local-lens lg-generated-lens";
    copy.className = "lg-local-lens-copy";
    lens.setAttribute("aria-hidden", "true");
    lens.append(copy);
    cloneVisualChildren(action, copy);
    copyActionTypography(action, copy);
    action.append(lens);
    const state = { lens, copy };
    this.localLenses.set(action, state);
    return state;
  }

  closest(target, query) {
    if (!target || target.nodeType !== 1) return null;
    const match = target.closest(query);
    if (!match || match.closest(".lg-generated-lens")) return null;
    const boundary = this.root.nodeType === 9 ? this.document.documentElement : this.root;
    return boundary.contains(match) ? match : null;
  }

  handlePointerMove(event) {
    if (this.paused) return;
    this.pendingPointer = { target: event.target, x: event.clientX, y: event.clientY };
    if (this.pointerFrame) return;
    this.pointerFrame = this.document.defaultView.requestAnimationFrame((time) => this.renderPointer(time));
  }

  renderPointer(time) {
    this.pointerFrame = 0;
    if (!this.pendingPointer || time - this.lastPointerFrameAt < this.options.pointerFrameMs) {
      if (this.pendingPointer) this.pointerFrame = this.document.defaultView.requestAnimationFrame((next) => this.renderPointer(next));
      return;
    }
    this.lastPointerFrameAt = time;
    const { target, x, y } = this.pendingPointer;
    this.pendingPointer = null;
    const surface = this.closest(target, this.options.surfaceSelector);
    if (this.activeSurface && this.activeSurface !== surface) this.activeSurface.classList.remove("lg-pointer-active");
    this.activeSurface = surface;
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    const localX = ((x - rect.left) / Math.max(rect.width, 1)) * 100;
    const localY = ((y - rect.top) / Math.max(rect.height, 1)) * 100;
    surface.style.setProperty("--lg-x", `${Math.max(0, Math.min(100, localX)).toFixed(2)}%`);
    surface.style.setProperty("--lg-y", `${Math.max(0, Math.min(100, localY)).toFixed(2)}%`);
    surface.classList.add("lg-pointer-active");
  }

  handlePointerOver(event) {
    const action = this.closest(event.target, this.options.actionSelector);
    if (!action || action === this.activeAction) return;
    this.activeAction = action;
    this.showAction(action, false);
  }

  handlePointerOut(event) {
    const action = this.closest(event.target, this.options.actionSelector);
    if (!action || action.contains(event.relatedTarget)) return;
    action.classList.remove("lg-lens-active", "lg-pressed");
    const group = action.closest(this.options.groupSelector);
    if (group && !group.contains(event.relatedTarget)) this.hideGroupLens(group);
    if (this.activeAction === action) this.activeAction = null;
  }

  handlePointerDown(event) {
    const action = this.closest(event.target, this.options.actionSelector);
    if (!action) return;
    action.classList.add("lg-pressed");
    const group = action.closest(this.options.groupSelector);
    if (group) this.groups.get(group)?.lens.classList.add("lg-pressed");
  }

  handlePointerUp() {
    this.root.querySelectorAll?.(".lg-pressed").forEach((element) => element.classList.remove("lg-pressed"));
  }

  handleFocusIn(event) {
    const action = this.closest(event.target, this.options.actionSelector);
    if (!action) return;
    action.classList.add("lg-focused");
    this.showAction(action, true);
  }

  handleFocusOut(event) {
    const action = this.closest(event.target, this.options.actionSelector);
    if (!action) return;
    action.classList.remove("lg-focused", "lg-lens-active");
    const group = action.closest(this.options.groupSelector);
    if (group && !group.contains(event.relatedTarget)) this.hideGroupLens(group);
  }

  showAction(action, fromKeyboard) {
    const group = action.closest(this.options.groupSelector);
    if (group && this.options.sharedLenses) {
      this.moveGroupLens(group, action, fromKeyboard);
    } else if (this.options.localLenses) {
      const state = this.ensureLocalLens(action);
      cloneVisualChildren(action, state.copy);
      copyActionTypography(action, state.copy);
      action.classList.add("lg-lens-active");
    }
  }

  moveGroupLens(group, target, immediate = false) {
    this.decorateGroup(group);
    const state = this.groups.get(group);
    if (!state) return;
    this.document.defaultView.clearTimeout(state.hideTimer);
    const groupRect = group.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetStyle = this.document.defaultView.getComputedStyle(target);
    state.current?.classList.remove("lg-lens-source-active");
    cloneVisualChildren(target, state.copy);
    copyActionTypography(target, state.copy);
    state.lens.style.setProperty("--lg-lens-radius", targetStyle.borderRadius || "999px");
    state.lens.style.width = `${targetRect.width}px`;
    state.lens.style.height = `${targetRect.height}px`;
    state.lens.style.transform = `translate3d(${targetRect.left - groupRect.left + group.scrollLeft}px, ${targetRect.top - groupRect.top + group.scrollTop}px, 0)`;
    if (immediate || !state.current || this.reducedMotionQuery?.matches) state.lens.classList.add("lg-lens-snap");
    state.lens.classList.add("lg-lens-visible");
    target.classList.add("lg-lens-source-active");
    this.document.defaultView.requestAnimationFrame(() => state.lens.classList.remove("lg-lens-snap"));
    state.current = target;
  }

  hideGroupLens(group) {
    const state = this.groups.get(group);
    if (!state) return;
    this.document.defaultView.clearTimeout(state.hideTimer);
    state.hideTimer = this.document.defaultView.setTimeout(() => {
      state.lens.classList.remove("lg-lens-visible", "lg-pressed");
      state.current?.classList.remove("lg-lens-source-active");
      state.current = null;
    }, 36);
  }

  handleScroll() {
    if (this.paused) return;
    this.host.classList.add("lg-scroll-active");
    this.groups.forEach((state) => {
      state.lens.classList.remove("lg-lens-visible");
      state.current?.classList.remove("lg-lens-source-active");
    });
    this.document.defaultView.clearTimeout(this.scrollTimer);
    this.scrollTimer = this.document.defaultView.setTimeout(() => {
      this.host.classList.remove("lg-scroll-active");
      this.groups.forEach((state, group) => {
        if (state.current?.matches(":hover, :focus-visible")) this.moveGroupLens(group, state.current, true);
      });
    }, this.options.scrollSettleMs);
  }

  handleResize() {
    this.queueLayout();
  }

  queueLayout() {
    if (this.layoutFrame) return;
    this.layoutFrame = this.document.defaultView.requestAnimationFrame(() => {
      this.layoutFrame = 0;
      this.groups.forEach((state, group) => {
        if (state.current) this.moveGroupLens(group, state.current, true);
      });
    });
  }

  handleVisibility() {
    if (this.document.hidden) this.pause();
    else this.resume();
  }

  setTheme(theme = "auto") {
    this.options.theme = ["auto", "light", "dark"].includes(theme) ? theme : "auto";
    this.applyTheme();
    return this;
  }

  applyTheme() {
    if (!this.host) return;
    const resolved = this.options.theme === "auto"
      ? (this.darkQuery?.matches ? "dark" : "light")
      : this.options.theme;
    this.host.setAttribute("data-lg-resolved-theme", resolved);
    this.host.classList.toggle("lg-reduce-motion", Boolean(this.reducedMotionQuery?.matches));
    this.host.classList.toggle("lg-reduce-transparency", Boolean(this.reducedTransparencyQuery?.matches));
  }

  pause() {
    this.paused = true;
    this.host?.classList.add("lg-paused");
    return this;
  }

  resume() {
    this.paused = false;
    this.host?.classList.remove("lg-paused");
    return this;
  }

  prune() {
    this.surfaces.forEach((surface) => {
      if (surface.isConnected) return;
      this.intersectionObserver?.unobserve(surface);
      this.surfaces.delete(surface);
    });
    this.groups.forEach((state, group) => {
      if (group.isConnected) return;
      this.document.defaultView.clearTimeout(state.hideTimer);
      this.groups.delete(group);
    });
  }

  destroy() {
    if (!this.mounted) return;
    this.abortController?.abort();
    this.cleanupCallbacks.splice(0).forEach((callback) => callback());
    this.intersectionObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    this.document.defaultView.cancelAnimationFrame(this.pointerFrame);
    this.document.defaultView.cancelAnimationFrame(this.layoutFrame);
    this.document.defaultView.cancelAnimationFrame(this.mutationFrame);
    this.document.defaultView.clearTimeout(this.scrollTimer);
    this.groups.forEach((state, group) => {
      this.document.defaultView.clearTimeout(state.hideTimer);
      state.lens.remove();
      group.classList.remove("lg-group");
    });
    this.surfaces.forEach((surface) => {
      surface.classList.remove("lg-surface", "lg-panel", "lg-control", "lg-field", "lg-badge", "lg-pointer-active", "lg-offscreen", "lg-shimmer");
    });
    this.root.querySelectorAll?.(".lg-local-lens").forEach((lens) => lens.remove());
    this.root.querySelectorAll?.(".lg-action").forEach((action) => action.classList.remove("lg-action", "lg-lens-active", "lg-lens-source-active", "lg-focused", "lg-pressed"));
    this.host.classList.remove("lg-root", "lg-scroll-active", "lg-paused", "lg-reduce-motion", "lg-reduce-transparency");
    this.host.removeAttribute("data-lg-resolved-theme");
    this.groups.clear();
    this.surfaces.clear();
    this.mounted = false;
  }
}

function createLiquidGlass(options = {}) {
  return new LiquidGlassController(options).mount();
}

function autoMount(options = {}) {
  if (typeof document === "undefined") return null;
  const start = () => {
    if (window.__liquidGlassController) return window.__liquidGlassController;
    window.__liquidGlassController = createLiquidGlass(options);
    return window.__liquidGlassController;
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
    return null;
  }
  return start();
}


  const api = Object.freeze({ LiquidGlassController, VERSION, autoMount, createLiquidGlass, normalizeOptions });
  global.LiquidGlass = api;
  const script = global.document?.currentScript;
  if (script?.hasAttribute("data-auto")) {
    autoMount({
      theme: script.dataset.theme || "auto",
      magnification: script.dataset.magnification || undefined
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
