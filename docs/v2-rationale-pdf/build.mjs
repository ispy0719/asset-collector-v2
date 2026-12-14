import fs from "node:fs";
import path from "node:path";
import { instance } from "@viz-js/viz";

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const diagramDir = path.join(root, "diagrams");
const viz = await instance();

const figures = ["fig1-assumptions", "fig2-fallback", "fig3-scan", "fig4-evolution"];
const svgs = {};

const heightTargets = { "fig2-fallback": 228 };

function fitSvg(svg, name) {
  const wPt = Number(/width="([\d.]+)pt"/.exec(svg)?.[1]);
  const hPt = Number(/height="([\d.]+)pt"/.exec(svg)?.[1]);
  const wMm = wPt * 0.352778;
  const hMm = hPt * 0.352778;
  const maxHeight = heightTargets[name] ?? 168;
  const scale = Math.min(1.12, 165 / wMm, maxHeight / hMm);
  const targetW = (wMm * scale).toFixed(1);
  return svg
    .replace(/\swidth="[\d.]+pt"/, "")
    .replace(/\sheight="[\d.]+pt"/, "")
    .replace(/<svg/, `<svg style="width:${targetW}mm;height:auto"`);
}

for (const name of figures) {
  const src = fs.readFileSync(path.join(diagramDir, `${name}.dot`), "utf8");
  const raw = viz.renderString(src, { format: "svg", engine: "dot" });
  const svg = raw
    .replace(/<\?xml[^>]*\?>\s*/g, "")
    .replace(/<!DOCTYPE[^>]*>\s*/g, "")
    .trim();
  fs.writeFileSync(path.join(diagramDir, `${name}.svg`), svg, "utf8");
  svgs[name] = fitSvg(svg, name);

  const w = /width="([\d.]+)pt"/.exec(svg)?.[1];
  const h = /height="([\d.]+)pt"/.exec(svg)?.[1];
  console.log(`${name}: ${w}pt x ${h}pt`);
}

const template = fs.readFileSync(path.join(root, "report.template.html"), "utf8");
const html = template
  .replace("{{FIG1}}", svgs["fig1-assumptions"])
  .replace("{{FIG2}}", svgs["fig2-fallback"])
  .replace("{{FIG3}}", svgs["fig3-scan"])
  .replace("{{FIG4}}", svgs["fig4-evolution"]);

fs.writeFileSync(path.join(root, "V2立项依据.html"), html, "utf8");
console.log("html written");
