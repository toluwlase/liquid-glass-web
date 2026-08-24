import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = resolve(projectRoot, "src/index.js");
const cssPath = resolve(projectRoot, "src/liquid-glass.css");
const distDirectory = resolve(projectRoot, "dist");
const banner = "/*! Liquid Glass Web v0.1.0 | MIT License | github.com/toluwlase/liquid-glass-web */\n";

await mkdir(distDirectory, { recursive: true });
const [source, css] = await Promise.all([
  readFile(sourcePath, "utf8"),
  readFile(cssPath, "utf8")
]);

const browserSource = source
  .replace(/^export \{ LiquidGlassController, VERSION, autoMount, createLiquidGlass, normalizeOptions \};\n/m, "")
  .replace(/^export default createLiquidGlass;\n?/m, "");

const globalBuild = `${banner}(function (global) {
  "use strict";
${browserSource}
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
`;

await Promise.all([
  writeFile(resolve(distDirectory, "liquid-glass.esm.js"), `${banner}${source}`, "utf8"),
  writeFile(resolve(distDirectory, "liquid-glass.js"), globalBuild, "utf8"),
  writeFile(resolve(distDirectory, "liquid-glass.css"), `${banner}${css}`, "utf8")
]);

console.log("Built ESM, browser-global, and CSS distributions.");
