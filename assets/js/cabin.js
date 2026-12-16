/* Vẽ hình minh họa sơ bộ bằng SVG: cabin nhìn từ cửa, mặt sàn, mặt bằng và mặt cắt hố thang.
   Không dùng ảnh; chỉ là sơ đồ để khách hình dung lựa chọn. Dùng chung cho website và trang quản trị. */
(function (g) {
  "use strict";
  let seq = 0;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = (v) => Number(v).toLocaleString("vi-VN");

  /* ---------- Bề mặt vật liệu ---------- */
  function finishDefs(id, key) {
    const lines = (base, line) => `<pattern id="${id}" width="6" height="40" patternUnits="userSpaceOnUse"><rect width="6" height="40" fill="${base}"/><path d="M1 0v40M3.5 0v40" stroke="${line}" stroke-width=".6" opacity=".55"/></pattern>`;
    const grad = (stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
    switch (key) {
      case "guong": return grad([[0, "#F4F5F6"], [0.35, "#A9AEB4"], [0.55, "#E9EBED"], [0.8, "#8E949B"], [1, "#DADDE0"]]);
      case "vang": return grad([[0, "#F6E7BC"], [0.35, "#B98C3F"], [0.55, "#F1DDA6"], [0.8, "#A57A32"], [1, "#E8CF92"]]);
      case "vang-soc": return lines("#CFAE68", "#A68240");
      case "kinh": return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#DCEBEF"/><stop offset=".5" stop-color="#B7CFD6"/><stop offset="1" stop-color="#D4E5EA"/></linearGradient>`;
      default: return lines("#C3C6CA", "#9EA2A8");
    }
  }

  function patternDefs(id, key, ink) {
    const s = `stroke="${ink}" fill="none" stroke-width="1.2"`;
    switch (key) {
      case "o-vuong": return `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="16" height="16" ${s}/></pattern>`;
      case "kim-cuong": return `<pattern id="${id}" width="20" height="30" patternUnits="userSpaceOnUse"><path d="M10 1 19 15 10 29 1 15Z" ${s}/></pattern>`;
      case "hoa-van": return `<pattern id="${id}" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="7" r="7" ${s}/><circle cx="14" cy="21" r="7" ${s}/><circle cx="7" cy="14" r="7" ${s}/><circle cx="21" cy="14" r="7" ${s}/></pattern>`;
      case "song": return `<pattern id="${id}" width="16" height="40" patternUnits="userSpaceOnUse"><path d="M8 0c6 10-6 10 0 20s-6 10 0 20" ${s}/></pattern>`;
      default: return "";
    }
  }

  const FLOOR = {
    "granite-den": { base: "#2E2F33", alt: "#46474C", dot: ["#8B8D92", "#C9CACE"] },
    "granite-trang": { base: "#DAD7D1", alt: "#C4C0B8", dot: ["#8F8A82", "#F6F4EF"] },
    "marble-vang": { base: "#E6D4A8", alt: "#CDB57F", vein: "#B79B5F" },
    "van-go": { base: "#A8774A", alt: "#8E6038", wood: true },
    pvc: { base: "#9C9B96", alt: "#86857F" }
  };

  function floorDefs(id, key, alt) {
    const m = FLOOR[key] || FLOOR["granite-den"];
    const base = alt ? m.alt : m.base;
    if (m.wood) return `<pattern id="${id}" width="60" height="18" patternUnits="userSpaceOnUse"><rect width="60" height="18" fill="${base}"/><path d="M0 17.5h60M30 0v18" stroke="#6E4A2A" stroke-width="1"/><path d="M4 6c10-2 18 2 24 0M34 11c8-2 16 2 22 0" stroke="#7B5331" stroke-width=".7" fill="none"/></pattern>`;
    if (m.vein) return `<pattern id="${id}" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="${base}"/><path d="M0 20c20 6 30-10 50 4s22 10 30 6M10 80c10-20 30-18 40-40" stroke="${m.vein}" stroke-width="1" fill="none" opacity=".8"/></pattern>`;
    if (m.dot) return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${base}"/><circle cx="3" cy="4" r=".9" fill="${m.dot[0]}"/><circle cx="10" cy="9" r=".7" fill="${m.dot[1]}"/><circle cx="6" cy="12" r=".6" fill="${m.dot[0]}"/></pattern>`;
    return `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="${base}"/><path d="M0 29.5h30M29.5 0v30" stroke="#7E7D78" stroke-width=".6"/></pattern>`;
  }

  /* Lớp lát sàn trong một khung chữ nhật (x, y, w, h). */
  function floorLayer(uid, sel, x, y, w, h) {
    const layout = sel.floorLayout || "tron";
    const main = `url(#${uid}-fl)`, alt = `url(#${uid}-fl2)`;
    let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${main}"/>`;
    if (layout === "o-co") {
      out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${uid}-chk)"/>`;
    } else if (layout === "vien") {
      const b = Math.min(w, h) * 0.1;
      out += `<rect x="${x + b / 2}" y="${y + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${FLOOR[sel.floor]?.wood ? "#5A3B20" : "#1F2023"}" stroke-width="${b}"/><rect x="${x + b}" y="${y + b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="none" stroke="#C9A55E" stroke-width="2"/>`;
    } else if (layout === "trung-tam") {
      const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * 0.3;
      out += `<path d="M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z" fill="${alt}" stroke="#C9A55E" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="${main}" stroke="#C9A55E" stroke-width="2"/>`;
    }
    return out;
  }

  function commonDefs(uid, sel) {
    const ink = /vang/.test(sel.wall) ? "#7A5A22" : sel.wall === "kinh" ? "#6F8F98" : "#6C7178";
    return `<defs>
${finishDefs(uid + "-wall", sel.wall)}
${finishDefs(uid + "-door", sel.door === "vang" ? "vang" : sel.door === "kinh" ? "kinh" : "soc")}
${patternDefs(uid + "-pat", sel.wallPattern, ink)}
${patternDefs(uid + "-cpat", "hoa-van", "#8A6A2C")}
${floorDefs(uid + "-fl", sel.floor, false)}
${floorDefs(uid + "-fl2", sel.floor, true)}
<pattern id="${uid}-chk" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="30" height="30" fill="url(#${uid}-fl2)"/><rect x="30" y="30" width="30" height="30" fill="url(#${uid}-fl2)"/></pattern>
<radialGradient id="${uid}-led"><stop offset="0" stop-color="#FFFBEA"/><stop offset=".6" stop-color="#FFF4CF"/><stop offset="1" stop-color="#FFF4CF" stop-opacity="0"/></radialGradient>
</defs>`;
  }

  /* ---------- Cabin nhìn từ cửa ---------- */
  function cabin(sel, dims = {}) {
    const uid = "cb" + ++seq;
    const cabW = dims.cabW || 1200, cabD = dims.cabD || 1000, cabH = dims.cabH || 2300;
    const W = 400, H = 470, m = 18;
    const k = Math.max(0.42, Math.min(0.62, 0.78 - (cabD / cabW) * 0.25));
    const bw = (W - 2 * m) * k, bh = (H - 2 * m) * k;
    const bx = (W - bw) / 2, by = (H - bh) / 2 - 4;
    const L = m, R = W - m, T = m, B = H - m;
    const pt = (a) => a.map((p) => p.join(",")).join(" ");
    const ceil = [[L, T], [R, T], [bx + bw, by], [bx, by]];
    const floor = [[L, B], [R, B], [bx + bw, by + bh], [bx, by + bh]];
    const left = [[L, T], [bx, by], [bx, by + bh], [L, B]];
    const right = [[R, T], [bx + bw, by], [bx + bw, by + bh], [R, B]];
    const hasPat = sel.wallPattern && sel.wallPattern !== "none";

    let ceilingArt = "";
    if (sel.ceiling === "led-tron") {
      for (const fx of [0.3, 0.7]) for (const fy of [0.35, 0.75]) {
        const x0 = L + (bx - L) * fy, x1 = R - (R - bx - bw) * fy;
        const cx = x0 + (x1 - x0) * fx, cy = T + (by - T) * fy;
        ceilingArt += `<ellipse cx="${cx}" cy="${cy}" rx="${10 + 8 * (1 - fy)}" ry="${4 + 3 * (1 - fy)}" fill="url(#${uid}-led)"/><ellipse cx="${cx}" cy="${cy}" rx="${5 + 4 * (1 - fy)}" ry="${2 + 1.5 * (1 - fy)}" fill="#FFFDF4"/>`;
      }
    } else if (sel.ceiling === "led-day") {
      ceilingArt = `<polygon points="${pt([[L + 26, T + 6], [R - 26, T + 6], [bx + bw - 8, by - 4], [bx + 8, by - 4]])}" fill="none" stroke="#FFF6D8" stroke-width="4" opacity=".95"/>`;
    } else if (sel.ceiling === "mica") {
      ceilingArt = `<polygon points="${pt([[L + 50, T + 10], [R - 50, T + 10], [bx + bw - 20, by - 8], [bx + 20, by - 8]])}" fill="#FBF8EE" stroke="#C3C6CA" stroke-width="3"/>`;
    } else if (sel.ceiling === "hoa-van") {
      ceilingArt = `<polygon points="${pt([[L + 30, T + 8], [R - 30, T + 8], [bx + bw - 10, by - 6], [bx + 10, by - 6]])}" fill="url(#${uid}-cpat)" stroke="#B48A3C" stroke-width="2"/>`;
    }

    const railY = by + bh * (1 - 900 / cabH);
    const rail = sel.handrail && sel.handrail !== "none"
      ? `<line x1="${bx + 10}" y1="${railY}" x2="${bx + bw - 10}" y2="${railY}" stroke="${sel.handrail === "vang" ? "#B8913F" : "#8E949B"}" stroke-width="5" stroke-linecap="round"/><line x1="${bx + 10}" y1="${railY}" x2="${bx + bw - 10}" y2="${railY}" stroke="#fff" stroke-width="1.2" opacity=".6"/>`
      : "";

    const panel = hasPat ? `<rect x="${bx + bw * 0.22}" y="${by + bh * 0.08}" width="${bw * 0.56}" height="${bh * 0.62}" fill="url(#${uid}-pat)" stroke="${/vang/.test(sel.wall) ? "#9C7834" : "#7E848B"}" stroke-width="1.5"/>` : "";
    const glassOut = sel.wall === "kinh" ? `<path d="M${bx + 12} ${by + bh * 0.85}l${bw * 0.3} ${-bh * 0.5}M${bx + bw * 0.55} ${by + bh * 0.9}l${bw * 0.35} ${-bh * 0.6}" stroke="#fff" stroke-width="2" opacity=".6"/>` : "";

    return `<svg xmlns="http://www.w3.org/2000/svg" class="cabin-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hình minh họa cabin: vách ${esc(sel.wallName || "")}, sàn ${esc(sel.floorName || "")}">
${commonDefs(uid, sel)}
<clipPath id="${uid}-fc"><polygon points="${pt(floor)}"/></clipPath>
<rect width="${W}" height="${H}" fill="#2A2E35"/>
<polygon points="${pt(ceil)}" fill="${sel.ceiling === "hoa-van" ? "#D9C089" : "#BFC3C8"}"/>
${ceilingArt}
<g clip-path="url(#${uid}-fc)">${floorLayer(uid, sel, L, by + bh, R - L, B - by - bh)}</g>
<polygon points="${pt(floor)}" fill="#000" opacity=".12"/>
<polygon points="${pt(left)}" fill="url(#${uid}-wall)"/><polygon points="${pt(left)}" fill="#000" opacity=".16"/>
<polygon points="${pt(right)}" fill="url(#${uid}-wall)"/><polygon points="${pt(right)}" fill="#000" opacity=".08"/>
<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#${uid}-wall)"/>
${glassOut}${panel}${rail}
<rect x="${bx + bw - 22}" y="${by + bh * 0.42}" width="12" height="${bh * 0.2}" rx="2" fill="#1F2226" opacity=".85"/>
<path d="M0 0H${W}V${H}H0Z M${m} ${m}V${H - m}H${W - m}V${m}Z" fill="url(#${uid}-door)" fill-rule="evenodd"/>
<path d="M0 0H${W}V${H}H0Z M${m} ${m}V${H - m}H${W - m}V${m}Z" fill="#000" opacity=".1" fill-rule="evenodd"/>
</svg>`;
  }

  /* ---------- Mặt sàn nhìn từ trên ---------- */
  function floorPlan(sel, dims = {}) {
    const uid = "fp" + ++seq;
    const cabW = dims.cabW || 1200, cabD = dims.cabD || 1000;
    const S = 220 / Math.max(cabW, cabD);
    const w = cabW * S, h = cabD * S;
    return `<svg xmlns="http://www.w3.org/2000/svg" class="floor-svg" viewBox="-4 -4 ${w + 8} ${h + 8}" role="img" aria-label="Mặt sàn cabin ${n(cabW)} × ${n(cabD)} mm, ${esc(sel.floorName || "")}">
${commonDefs(uid, sel)}
${floorLayer(uid, sel, 0, 0, w, h)}
<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#2A2E35" stroke-width="2"/>
</svg>`;
  }

  /* ---------- Mặt bằng hố thang ---------- */
  function shaftPlan(r, opt) {
    const { w, d, kind } = r;
    const t = 200, pad = 520;
    const fr = opt.frame;
    const cabW = opt.cabW, cabD = opt.cabD;
    const inX = fr / 2, inY = fr / 2;
    const cabX = opt.cw === "side" ? inX + 120 : (w - cabW) / 2;
    const cabY = opt.cw === "rear" ? d - inY - cabD - 80 : (d - cabD) / 2 + 40;
    const cw = opt.cw === "rear"
      ? { x: (w - Math.min(cabW * 0.7, 900)) / 2, y: inY + 60, w: Math.min(cabW * 0.7, 900), h: 160 }
      : { x: w - inX - 220, y: (d - Math.min(cabD * 0.7, 900)) / 2, w: 160, h: Math.min(cabD * 0.7, 900) };
    const doorX = cabX + (cabW - opt.doorW) / 2;
    const sp = "sp" + ++seq;
    const fs = Math.max(70, Math.min(w, d) / 16);
    const wall = kind === "glass"
      ? `<rect x="${-40}" y="${-40}" width="${w + 80}" height="${d + 80}" fill="none" stroke="#2A2E35" stroke-width="40"/><rect x="${inX - 40}" y="${inY - 40}" width="${w - fr + 80}" height="${d - fr + 80}" fill="none" stroke="#8C97AA" stroke-width="6" stroke-dasharray="30 20"/>`
      : `<path d="M${-t} ${-t}H${w + t}V${d + t}H${-t}Z M0 0V${d}H${w}V0Z" fill="url(#${sp}-hatch)" fill-rule="evenodd" stroke="#2A2E35" stroke-width="6"/>`;
    const dim = (x1, y1, x2, y2, label, vertical) => {
      const tx = vertical ? x1 - fs * 0.6 : (x1 + x2) / 2, ty = vertical ? (y1 + y2) / 2 : y1 - fs * 0.45;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#75561A" stroke-width="5" marker-start="url(#${sp}-tick)" marker-end="url(#${sp}-tick)"/>
<text x="${tx}" y="${ty}" font-size="${fs}" fill="#75561A" font-weight="700" text-anchor="middle"${vertical ? ` transform="rotate(-90 ${tx} ${ty})"` : ""}>${n(label)}</text>`;
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" class="plan-svg" viewBox="${-pad} ${-pad} ${w + 2 * pad} ${d + 2 * pad}" role="img" aria-label="Mặt bằng hố thang ${n(w)} × ${n(d)} mm, cabin ${n(cabW)} × ${n(cabD)} mm, cửa ${n(opt.doorW)} mm">
<defs>
<pattern id="${sp}-hatch" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="60" height="60" fill="#E4DDD0"/><path d="M0 0v60" stroke="#8C8577" stroke-width="8"/></pattern>
<marker id="${sp}-tick" viewBox="-5 -5 10 10" markerWidth="8" markerHeight="8" orient="auto"><path d="M-3 3L3 -3" stroke="#75561A" stroke-width="1.5"/></marker>
</defs>
${wall}
<rect x="${cw.x}" y="${cw.y}" width="${cw.w}" height="${cw.h}" fill="#5E5A53"/>
<text x="${cw.x + cw.w / 2}" y="${cw.y + cw.h / 2}" font-size="${fs * 0.7}" fill="#fff" text-anchor="middle" dominant-baseline="central"${opt.cw === "side" ? ` transform="rotate(-90 ${cw.x + cw.w / 2} ${cw.y + cw.h / 2})"` : ""}>Đối trọng</text>
<rect x="${cabX}" y="${cabY}" width="${cabW}" height="${cabD}" fill="#F2EEE6" stroke="#2A2E35" stroke-width="10"/>
<text x="${cabX + cabW / 2}" y="${cabY + cabD / 2}" font-size="${fs}" fill="#17191D" font-weight="700" text-anchor="middle" dominant-baseline="central">Cabin</text>
<rect x="${cabX - 70}" y="${cabY + cabD / 2 - 45}" width="60" height="90" fill="#2A2E35"/><rect x="${cabX + cabW + 10}" y="${cabY + cabD / 2 - 45}" width="60" height="90" fill="#2A2E35"/>
<line x1="${doorX}" y1="${d}" x2="${doorX + opt.doorW}" y2="${d}" stroke="#fff" stroke-width="${kind === "glass" ? 60 : t + 14}"/>
<line x1="${doorX}" y1="${cabY + cabD + 30}" x2="${doorX + opt.doorW}" y2="${cabY + cabD + 30}" stroke="#D2AE6D" stroke-width="22"/>
${dim(0, -pad * 0.55, w, -pad * 0.55, w)}
${dim(-pad * 0.55, 0, -pad * 0.55, d, d, true)}
${dim(cabX, cabY + cabD * 0.25, cabX + cabW, cabY + cabD * 0.25, cabW)}
${dim(cabX + cabW * 0.82, cabY, cabX + cabW * 0.82, cabY + cabD, cabD, true)}
${dim(doorX, d + pad * 0.5, doorX + opt.doorW, d + pad * 0.5, opt.doorW)}
<text x="${w / 2}" y="${d + pad * 0.92}" font-size="${fs * 0.8}" fill="#5E5A53" text-anchor="middle">Phía cửa tầng</text>
</svg>`;
  }

  /* ---------- Mặt cắt đứng ---------- */
  function shaftSection(r) {
    const pit = r.pit ?? r.clearance.pit, oh = r.oh ?? r.clearance.oh;
    const stops = r.stops, H = r.floorH;
    let shown = [...Array(stops).keys()];
    if (stops > 7) shown = [0, 1, 2, -1, stops - 2, stops - 1];
    const unit = 60, gapUnit = 28, pitU = 46, ohU = 66;
    const rows = shown.length;
    const totalH = pitU + (rows - 1) * unit + ohU;
    const W = 300, x0 = 90, x1 = 230;
    const y = (i) => pitU + (rows - 1 - i) * unit;
    let out = `<svg xmlns="http://www.w3.org/2000/svg" class="section-svg" viewBox="0 -14 ${W} ${totalH + 40}" role="img" aria-label="Mặt cắt hố thang: ${stops} điểm dừng, cao tầng ${n(H)} mm, PIT ${n(pit)} mm, OH ${n(oh)} mm">`;
    out += `<rect x="${x0}" y="0" width="${x1 - x0}" height="${totalH}" fill="#F8F5F0" stroke="#2A2E35" stroke-width="2"/>`;
    out += `<rect x="${x0}" y="${totalH - pitU}" width="${x1 - x0}" height="${pitU}" fill="#E4DDD0"/>`;
    shown.forEach((f, i) => {
      const yy = totalH - y(i);
      if (f === -1) { out += `<text x="${(x0 + x1) / 2}" y="${yy + 6}" font-size="18" text-anchor="middle" fill="#5E5A53">⋮</text>`; return; }
      const el = f * H / 1000;
      out += `<line x1="${x0 - 40}" y1="${yy}" x2="${x1}" y2="${yy}" stroke="#2A2E35" stroke-width="2"/>`;
      out += `<text x="${x0 - 44}" y="${yy - 4}" font-size="11" text-anchor="end" fill="#17191D" font-weight="700">T${f + 1}</text>`;
      out += `<text x="${x0 - 44}" y="${yy + 12}" font-size="10" text-anchor="end" fill="#5E5A53">${f === 0 ? "±0,00" : "+" + el.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</text>`;
    });
    const top = totalH - y(rows - 1);
    const lbl = (ya, yb, t) => `<line x1="${x1 + 12}" y1="${ya}" x2="${x1 + 12}" y2="${yb}" stroke="#75561A" stroke-width="1.5"/><text x="${x1 + 18}" y="${(ya + yb) / 2 + 4}" font-size="11" fill="#75561A" font-weight="700">${t}</text>`;
    out += lbl(totalH - pitU, totalH, `PIT ${n(pit)}`);
    out += lbl(0, top, `OH ${n(oh)}`);
    out += `<rect x="${(x0 + x1) / 2 - 28}" y="${totalH - y(0) - 44}" width="56" height="44" fill="#D2AE6D" stroke="#75561A"/>`;
    out += `<text x="${(x0 + x1) / 2}" y="${totalH + 26}" font-size="11" text-anchor="middle" fill="#5E5A53">Hành trình ${n((stops - 1) * H)} mm</text></svg>`;
    return out;
  }

  g.FujiCabin = { cabin, floorPlan, shaftPlan, shaftSection };
})(typeof window !== "undefined" ? window : globalThis);
