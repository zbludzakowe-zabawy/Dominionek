// Lista kart wszystkich pakietów do PDF (A4) – wersja zaakceptowana przez użytkownika (2.12.2026).
// Użycie: node_modules/.bin/vite-node scripts/cards-pdf.ts -- <plik.pdf>
import { writeFileSync } from "fs";
import { createRequire } from "module";
// Playwright jest zainstalowany globalnie (środowisko chmurowe), nie w zależnościach projektu.
const { chromium } = createRequire(import.meta.url)("playwright");
import { CARDS, SETS } from "../src/engine/cards/index";
import { cardArt, setSymbol } from "../src/ui/art";
import { tr } from "../src/i18n";
import type { CardDef } from "../src/engine/card";

const out = process.argv[process.argv.length - 1];
if (!out.endsWith(".pdf")) throw new Error("Podaj ścieżkę pliku .pdf");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const cost = (c: CardDef) =>
  `<span class="coin">${c.cost}</span>` +
  (c.potionCost ? `<span class="pot">+${c.potionCost} ⚗</span>` : "");
function effect(c: CardDef) {
  const parts: string[] = [];
  const p = c.plus ?? {};
  for (const k of ["cards", "actions", "buys", "coins"] as const)
    if (p[k]) parts.push(tr("pl", "plus." + k, { n: p[k]! }));
  if (p.potions) parts.push(`+${p.potions} Eliksir`);
  if (c.coins)
    parts.push(
      `Skarb wart ${c.coins} ${c.coins === 1 ? "monetę" : c.coins < 5 ? "monety" : "monet"}`,
    );
  if (c.potions) parts.push(`daje ${c.potions} Eliksir`);
  if (c.vp) parts.push(`${c.vp} PZ`);
  const head = parts.length ? `<b>${esc(parts.join(", "))}</b>` : "";
  const txt = c.text.pl
    ? esc(c.text.pl).replace(/\{P\}/g, '<span class="pot">⚗</span>')
    : "";
  return [head, txt].filter(Boolean).join("<br>");
}
function row(c: CardDef) {
  const a = cardArt(c);
  const types = c.types.map((t) => tr("pl", "type." + t)).join(" – ");
  return `<tr><td class="art"><div style='background:${a.bg};background-size:cover'>${a.svg}</div></td>
<td class="nm"><div class="pl">${esc(c.name.pl)}</div><div class="en">${esc(c.name.en)}</div><div class="ty">${esc(types)}</div></td>
<td class="cost">${cost(c)}</td><td class="tx">${effect(c)}</td></tr>`;
}
const all = Object.values(CARDS);
const sorted = (l: CardDef[]) =>
  l.sort(
    (x, y) =>
      x.cost - y.cost ||
      (x.potionCost ?? 0) - (y.potionCost ?? 0) ||
      x.name.pl.localeCompare(y.name.pl, "pl"),
  );
let body = "";
for (const s of SETS.filter((s) => s.available)) {
  const cs = sorted(all.filter((c) => c.set === s.id));
  const kingdom = cs.filter(
    (c) =>
      (c.symbol ?? c.set) === s.id &&
      !["dragongold", "palace", "elixir"].includes(c.id),
  );
  const sym = setSymbol(cs[0]);
  const ex = sorted(
    all.filter(
      (c) =>
        (["dragongold", "palace", "elixir"].includes(c.id) &&
          (c.symbol ?? c.set) === s.id) ||
        (["dragongold", "palace", "elixir"].includes(c.id) && c.set === s.id),
    ),
  );
  body += `<section><h2><span class="sym">${sym}</span>${esc(s.name.pl)} <small>${esc(s.name.en)} · ${kingdom.length} kart Królestwa</small></h2>
<table>${kingdom.map(row).join("")}</table>`;
  if (ex.length)
    body += `<h3>Karty dodatkowe (poza Królestwem)</h3><table>${ex.map(row).join("")}</table>`;
  body += `</section>`;
}
const basics = sorted(
  all.filter(
    (c) =>
      c.set === "basic" && !["dragongold", "palace", "elixir"].includes(c.id),
  ),
);
body += `<section><h2>Karty podstawowe <small>Basic cards</small></h2><table>${basics.map(row).join("")}</table></section>`;
const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Crownforge – lista kart</title><style>
@page{size:A4;margin:12mm 11mm}
body{font-family:'DejaVu Sans',sans-serif;color:#222;font-size:9.5pt;margin:0}
h1{font-family:'DejaVu Serif',serif;font-size:20pt;margin:0 0 2mm}
.lead{color:#666;margin:0 0 4mm}
section{break-before:page}section:first-of-type{break-before:auto}
h2{font-family:'DejaVu Serif',serif;font-size:15pt;margin:0 0 3mm;border-bottom:1.5px solid #8a6d3b;padding-bottom:1.5mm;display:flex;align-items:center;gap:2.5mm}
h2 small{font-family:'DejaVu Sans';font-size:9pt;color:#777;font-weight:normal;margin-left:auto}
h3{break-after:avoid;font-size:10.5pt;margin:4mm 0 2mm;color:#8a6d3b}
.sym{width:8mm;height:8mm;color:#8a6d3b;display:inline-block}.sym svg{width:100%;height:100%}
table{width:100%;border-collapse:collapse}
tr{break-inside:avoid;border-bottom:.5px solid #ddd}
td{vertical-align:top;padding:1.6mm 1.5mm}
td.art{width:17mm;padding-left:0}td.art div{width:17mm;height:13mm;border-radius:1.5mm;overflow:hidden;border:.5px solid #bbb}
td.art svg{width:100%;height:100%;display:block}
td.nm{width:36mm}.pl{font-weight:bold;font-size:10.5pt}.en{color:#777;font-style:italic;font-size:8.5pt}.ty{color:#8a6d3b;font-size:8pt;margin-top:.6mm}
td.cost{width:13mm;white-space:nowrap}
.coin{display:inline-block;width:6.2mm;height:6.2mm;line-height:6.2mm;border-radius:50%;background:#e8c35a;border:.6px solid #a8862a;text-align:center;font-family:'DejaVu Serif';font-weight:bold;font-size:9.5pt}
.pot{color:#6b3fa0;font-size:8pt;margin-left:.8mm}
td.tx{line-height:1.38}td.tx b{color:#333}
</style></head><body><h1>Crownforge – lista kart</h1><p class="lead">Karty w kolejności od najtańszej. Pogrubione: bonusy standardowe. Stan na ${new Date().toLocaleDateString("pl-PL")}.</p>${body}</body></html>`;
const htmlPath = out.replace(/\.pdf$/, ".html");
writeFileSync(htmlPath, html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(
  "file://" +
    (htmlPath.startsWith("/") ? htmlPath : process.cwd() + "/" + htmlPath),
);
await page.pdf({
  path: out,
  format: "A4",
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate:
    '<div style="font-size:7pt;width:100%;text-align:center;color:#999"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
});
await browser.close();
console.log("PDF:", out, "–", all.length, "kart");
