// Liquid glass (@duwop/effect-glass): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.
//
// Frost works everywhere. Edge refraction (the bend at the rim) needs backdrop-filter: url(#svg), which only
// Chromium draws; Firefox accepts it and draws nothing (see-through) and Safari ignores it. So refraction is
// switched on here, by data-glass="refract" on <html>, only in desktop Chromium. Phones get frost: it is GPU heavy.

import type { Effect } from "@/lib/theme";
import "./glass.css";

export const effect: Effect = {
  id: "glass",
  name: "Liquid glass",
  note: "Header, menus, dialogs and buttons turn to glass over the page. Best on a colourful theme such as Liquid.",
  order: 8,
};

// Displacement map: red runs left to right, green top to bottom, neutral grey in the middle, so the rim samples
// the page just outside the pane and the centre stays still. Stretched to each surface (objectBoundingBox).
const MAP =
  "data:image/svg+xml," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100' preserveAspectRatio='none'>" +
      "<defs><linearGradient id='x'><stop offset='0' stop-color='#000'/><stop offset='1' stop-color='#f00'/></linearGradient>" +
      "<linearGradient id='y' x2='0' y2='1'><stop offset='0' stop-color='#000'/><stop offset='1' stop-color='#0f0'/></linearGradient>" +
      "<filter id='b'><feGaussianBlur stdDeviation='5'/></filter></defs>" +
      "<rect width='100' height='100' fill='url(#x)'/>" +
      "<rect width='100' height='100' fill='url(#y)' style='mix-blend-mode:screen'/>" +
      "<rect x='14' y='14' width='72' height='72' rx='20' fill='#808080' filter='url(#b)'/></svg>",
  );

function addRefraction() {
  const ua = navigator.userAgent;
  const desktopChromium =
    /Chrome\//.test(ua) && !/Mobile|Android/.test(ua) && matchMedia("(pointer: fine)").matches;
  if (!desktopChromium || document.getElementById("duwop-glass")) return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.innerHTML =
    "<filter id='duwop-glass' x='0' y='0' width='1' height='1' primitiveUnits='objectBoundingBox' color-interpolation-filters='sRGB'>" +
    `<feImage href="${MAP}" x='0' y='0' width='1' height='1' preserveAspectRatio='none' result='map'/>` +
    "<feDisplacementMap in='SourceGraphic' in2='map' scale='0.12' xChannelSelector='R' yChannelSelector='G'/></filter>";
  document.body.appendChild(svg);
  document.documentElement.dataset.glass = "refract";
}

if (typeof document !== "undefined") {
  if (document.body) addRefraction();
  else document.addEventListener("DOMContentLoaded", addRefraction, { once: true });
  // Astro view transitions swap <body>, which takes the filter with it: put it back.
  document.addEventListener("astro:after-swap", addRefraction);
}
