/* MiRaíz · Iconos de trazo e ilustraciones de producto (respaldo cuando no hay foto) */
(function () {
  "use strict";
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* ---------------- Iconos (trazos 24×24) ---------------- */
  const ICONOS = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    campana: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    lugar: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    telefono: '<path d="M5 4h3.5l2 5-2.4 1.6a11 11 0 0 0 5.3 5.3L15 13.5l5 2V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mensaje: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 21l1.9-5.3A8 8 0 1 1 21 12z"/>',
    editar: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16z"/><path d="m14 6 4 4"/>',
    borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ojoNo: '<path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    atras: '<path d="m15 5-7 7 7 7"/>',
    reporte: '<path d="M5 20V11M12 20V5M19 20v-8"/>',
    salir: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    corazon: '<path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z"/>',
    hoja: '<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15z"/><path d="m5 19 8-8"/>',
    copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    lista: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alerta: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    canasta: '<path d="M3 10h18l-2 10H5z"/><path d="m8 10 4-6 4 6"/>',
  };
  const ic = (n, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

  /* ---------------- Ilustraciones de producto (sustituyen fotos) ---------------- */
  let semilla = 7;
  const rnd = () => ((semilla = (semilla * 9301 + 49297) % 233280) / 233280);
  const DIBUJO = {
    tomate: ["#FBE3DC", (x, y) => `<circle cx="${x - 30}" cy="${y + 14}" r="34" fill="#C62F24"/><circle cx="${x + 22}" cy="${y + 4}" r="42" fill="#DA3A2C"/>
      <ellipse cx="${x + 6}" cy="${y - 14}" rx="12" ry="7" fill="#F28B7B" opacity=".75"/><ellipse cx="${x - 42}" cy="${y + 2}" rx="8" ry="5" fill="#F28B7B" opacity=".7"/>
      <path d="M${x + 22} ${y - 40} l-16 -6 l11 12 l-17 5 l19 2 l-3 13 l10 -12 l11 9 l-5 -14 l15 -4 l-16 -3 z" fill="#2F7A3A"/>`],
    mora: ["#ECE3F1", (x, y) => {
      let s = `<path d="M${x + 6} ${y - 52} q40 -10 50 22 q-36 8 -50 -22z" fill="#3F8A4A"/>`;
      [[x - 22, y + 6], [x + 26, y + 14]].forEach(([cx, cy]) => {
        for (let r = -3; r <= 3; r++) for (let c = -2; c <= 2; c++) {
          const px = cx + c * 11 + (r % 2 ? 5 : 0), py = cy + r * 10;
          if (((px - cx) / 28) ** 2 + ((py - cy) / 34) ** 2 <= 1) s += `<circle cx="${px}" cy="${py}" r="7" fill="#3B1D45"/><circle cx="${px - 2}" cy="${py - 2}" r="2" fill="#8E5FA0"/>`;
        }
      });
      return s;
    }],
    aguacate: ["#E5F0DC", (x, y) => `<g transform="rotate(-18 ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="48" ry="62" fill="#2E4A1E"/><ellipse cx="${x}" cy="${y}" rx="41" ry="55" fill="#CFE08C"/>
      <ellipse cx="${x}" cy="${y + 4}" rx="30" ry="40" fill="#E7EFB3"/><circle cx="${x}" cy="${y + 12}" r="21" fill="#7A4A26"/><circle cx="${x - 6}" cy="${y + 6}" r="6" fill="#A06A3E"/></g>`],
    platano: ["#FFF4CC", (x, y) => [0, 1, 2].map((i) => `<path d="M${x - 58 + i * 8} ${y - 30 + i * 18} Q${x - 10} ${y + 44 + i * 10} ${x + 56} ${y - 26 + i * 16}" stroke="#E8B620" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M${x - 58 + i * 8} ${y - 30 + i * 18} Q${x - 10} ${y + 44 + i * 10} ${x + 56} ${y - 26 + i * 16}" stroke="#F7D35A" stroke-width="10" fill="none" stroke-linecap="round"/>`).join("") + `<rect x="${x + 50}" y="${y - 44}" width="14" height="22" rx="4" fill="#5C6B2E"/>`],
    papa: ["#F1E6D6", (x, y) => {
      let s = ""; semilla = 11;
      [[-40, 20], [0, 26], [40, 20], [-20, -8], [22, -6], [0, -32], [-52, -10], [52, -12]].forEach(([dx, dy]) => {
        s += `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${19 + rnd() * 5}" ry="${16 + rnd() * 4}" fill="#E3B348" stroke="#B9862A" stroke-width="2"/><circle cx="${x + dx - 5}" cy="${y + dy - 3}" r="1.8" fill="#9C6D1C"/><circle cx="${x + dx + 6}" cy="${y + dy + 4}" r="1.6" fill="#9C6D1C"/>`;
      });
      return s;
    }],
    lechuga: ["#E3F0E6", (x, y) => `<circle cx="${x}" cy="${y}" r="62" fill="#5E9E3A"/><circle cx="${x - 8}" cy="${y - 4}" r="48" fill="#86BE4E"/><circle cx="${x + 4}" cy="${y + 2}" r="34" fill="#AED572"/>
      <circle cx="${x}" cy="${y}" r="18" fill="#D4EBA0"/><path d="M${x} ${y} L${x - 40} ${y - 30} M${x} ${y} L${x + 44} ${y - 18} M${x} ${y} L${x - 20} ${y + 46} M${x} ${y} L${x + 30} ${y + 40}" stroke="#E8F5C8" stroke-width="3" fill="none"/>`],
    girasol: ["#E8F1F8", (x, y) => [[x - 40, y - 10, 30], [x + 30, y - 30, 34], [x + 20, y + 34, 26]].map(([cx, cy, r]) => {
      let p = `<path d="M${cx} ${cy + r} L${cx - 6} ${y + 120}" stroke="#4E8A3A" stroke-width="5"/>`;
      for (let a = 0; a < 360; a += 30) p += `<ellipse cx="${cx}" cy="${cy - r * 0.8}" rx="${r * 0.28}" ry="${r * 0.55}" fill="#F5BE1B" transform="rotate(${a} ${cx} ${cy})"/>`;
      return p + `<circle cx="${cx}" cy="${cy}" r="${r * 0.48}" fill="#6B3E14"/><circle cx="${cx - 3}" cy="${cy - 3}" r="${r * 0.2}" fill="#8A5524"/>`;
    }).join("")],
    rosas: ["#FDEFF3", (x, y) => [[x - 36, y - 6], [x + 30, y - 20], [x + 4, y + 30]].map(([cx, cy]) => `<path d="M${cx} ${cy + 22} L${x} ${y + 120}" stroke="#3F7A3A" stroke-width="5"/>
      <circle cx="${cx}" cy="${cy}" r="26" fill="#B81E3A"/><path d="M${cx - 14} ${cy + 4} a14 14 0 0 1 26 -6 a9 9 0 0 1 -16 6 a5 5 0 0 1 9 -3" stroke="#7E0F24" stroke-width="3" fill="none"/>`).join("")],
    abono: ["#EFE6DA", (x, y) => `<ellipse cx="${x}" cy="${y + 66}" rx="78" ry="12" fill="#5B3A1E" opacity=".35"/><path d="M${x - 50} ${y - 46} Q${x} ${y - 62} ${x + 50} ${y - 46} L${x + 58} ${y + 58} Q${x} ${y + 70} ${x - 58} ${y + 58} Z" fill="#A47B4F"/>
      <path d="M${x - 50} ${y - 46} Q${x} ${y - 30} ${x + 50} ${y - 46}" stroke="#7D5A35" stroke-width="4" fill="none"/><rect x="${x - 34}" y="${y - 14}" width="68" height="46" rx="6" fill="#F3E8DA"/>
      <path d="M${x - 12} ${y + 20}c0-16 10-24 24-24 0 16-10 24-24 24z" fill="#3F8A4A"/>`],
    frijol: ["#F5EEE6", (x, y) => {
      let s = ""; semilla = 5;
      for (let i = 0; i < 16; i++) {
        const a = rnd() * Math.PI * 2, d = rnd() * 52, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.8, rot = rnd() * 180;
        s += `<g transform="rotate(${rot} ${bx} ${by})"><ellipse cx="${bx}" cy="${by}" rx="16" ry="10" fill="#EAD9C6" stroke="#B79C80" stroke-width="1.5"/><ellipse cx="${bx - 5}" cy="${by - 2}" rx="5" ry="3" fill="#A3263A"/><ellipse cx="${bx + 6}" cy="${by + 3}" rx="4" ry="2.5" fill="#A3263A"/></g>`;
      }
      return s;
    }],
    cebolla: ["#F4E6EE", (x, y) => [[x - 30, y + 10, 40], [x + 32, y + 16, 34]].map(([cx, cy, r]) => `<path d="M${cx} ${cy - r - 26} q-4 14 0 22" stroke="#6A9A3A" stroke-width="5" fill="none"/>
      <path d="M${cx} ${cy - r - 4} C${cx + r * 1.2} ${cy - r * 0.6} ${cx + r * 1.1} ${cy + r} ${cx} ${cy + r} C${cx - r * 1.1} ${cy + r} ${cx - r * 1.2} ${cy - r * 0.6} ${cx} ${cy - r - 4}z" fill="#8B2F6B"/>
      <path d="M${cx} ${cy - r} C${cx + r * 0.5} ${cy - r * 0.4} ${cx + r * 0.5} ${cy + r * 0.8} ${cx} ${cy + r}" stroke="#C26AA0" stroke-width="2.5" fill="none"/>`).join("")],
    mango: ["#FFF0D9", (x, y) => `<g transform="rotate(25 ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="50" ry="64" fill="#F2A230"/><ellipse cx="${x + 14}" cy="${y - 16}" rx="30" ry="38" fill="#E4572E" opacity=".75"/>
      <ellipse cx="${x - 18}" cy="${y - 22}" rx="9" ry="14" fill="#FFD27A" opacity=".8"/><path d="M${x} ${y - 64} q20 -22 46 -14 q-20 20 -46 14z" fill="#3F8A4A"/></g>`],
  };
  function arte(tipo, ratio = 1, etiqueta = "") {
    const [bg, f] = DIBUJO[tipo] || DIBUJO.tomate;
    const h = Math.round(200 * ratio);
    return `<svg class="arte" viewBox="0 0 200 ${h}" role="img" aria-label="${esc(etiqueta)}" preserveAspectRatio="xMidYMid slice"><rect width="200" height="${h}" fill="${bg}"/>${f(100, h / 2)}</svg>`;
  }
  window.Ilus = { ICONOS, ic, arte, DIBUJO };
})();
