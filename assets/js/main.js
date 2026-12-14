(function () {
  "use strict";
  const D = window.FUJI;
  const C = D.company;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
  };
  /* One-time handoff between pages; keeps name and phone out of the URL. */
  const handoff = {
    put(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
    take(k) { try { const v = JSON.parse(sessionStorage.getItem(k)); sessionStorage.removeItem(k); return v; } catch { return null; } }
  };
  const money = (trieu) => {
    const v = Math.round(trieu);
    if (v >= 1000) return (v / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ";
    return v.toLocaleString("vi-VN") + " triệu";
  };
  const fmtDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  const mailto = (subject, body) => `mailto:${C.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const tel = (i = 0) => `tel:${C.phones[i].tel}`;

  /* Line icons (Lucide-style, 1.75px stroke) */
  const P = {
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    tool: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    zoom: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>'
  };
  const icon = (n, cls = "icon") => `<svg class="${cls}" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

  /* ---------- Layout ---------- */
  const NAV = [
    ["san-pham.html", "Sản phẩm"], ["dich-vu.html", "Dịch vụ"], ["du-toan.html", "Dự toán"],
    ["du-an.html", "Dự án"], ["blog.html", "Blog"], ["phan-hoi.html", "Phản hồi"], ["lien-he.html", "Liên hệ"]
  ];
  const currentFile = () => {
    const f = location.pathname.split("/").pop();
    return f && f.endsWith(".html") ? f : "index.html";
  };

  function renderLayout() {
    const cur = currentFile();
    const isCur = (h) => h === cur || (cur === "bai-viet.html" && h === "blog.html");
    document.body.insertAdjacentHTML("afterbegin", '<a class="skip-link" href="#main">Bỏ qua, đến nội dung chính</a>');
    const header = $("#site-header");
    if (header) header.outerHTML = `
<div class="topbar"><div class="container topbar-row">
  <span class="topbar-item">${icon("pin")}${esc(C.address)}</span>
  <span class="topbar-links">
    <a class="topbar-hotline" href="${tel(0)}">${icon("phone")}Hotline ${esc(C.phones[0].label)}</a>
    <a href="mailto:${C.email}">${icon("mail")}${esc(C.email)}</a>
    <a href="${C.facebook}" target="_blank" rel="noopener">${icon("facebook")}Facebook<span class="sr-only"> (mở tab mới)</span></a>
  </span>
</div></div>
<header class="site-header"><div class="container header-row">
  <a class="brand" href="index.html">
    <img src="assets/img/logo-mark.png" alt="" width="52" height="40">
    <span>Thang Máy Fuji ATS<small>${esc(C.tagline)}</small></span>
  </a>
  <div class="header-tools">
    <a class="icon-btn header-call" href="${tel()}" aria-label="Gọi ${esc(C.phones[0].label)}">${icon("phone")}</a>
    <button class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav"><span class="sr-only">Mở menu</span>${icon("menu")}</button>
  </div>
  <nav class="nav" id="main-nav" aria-label="Điều hướng chính">
    <ul>${[["index.html", "Trang chủ"], ...NAV].map(([h, t]) => `<li><a href="${h}"${isCur(h) ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}</ul>
    <div class="nav-cta">
      <a class="header-phone" href="${tel()}"><span class="header-phone-icon">${icon("phone")}</span><span><small>Hotline tư vấn</small>${esc(C.phones[0].label)}</span></a>
      <a class="btn btn--gold" href="bao-gia.html"${cur === "bao-gia.html" ? ' aria-current="page"' : ""}>Nhận báo giá</a>
    </div>
  </nav>
</div></header>`;

    const btn = $(".menu-toggle"), nav = $("#main-nav");
    if (btn) {
      const setOpen = (open) => {
        nav.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
        btn.innerHTML = `<span class="sr-only">${open ? "Đóng menu" : "Mở menu"}</span>${icon(open ? "close" : "menu")}`;
      };
      btn.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); btn.focus(); }
      });
    }

    const footer = $("#site-footer");
    if (footer) footer.outerHTML = `
<footer class="site-footer"><div class="container">
  <div class="footer-grid">
    <div class="footer-about">
      <a class="footer-brand" href="index.html"><span class="logo-chip"><img src="assets/img/logo-mark.png" alt="" width="52" height="40"></span><span>Thang Máy Fuji ATS<small>${esc(C.headline)}</small></span></a>
      <p>${esc(C.intro)}. ${esc(C.customize)}.</p>
      <p class="footer-values">${C.values.map((v) => `<span>${esc(v)}</span>`).join("")}</p>
    </div>
    <div><h2>Sản phẩm, dịch vụ</h2><ul>
      <li><a href="san-pham.html">Các dòng thang máy</a></li>
      <li><a href="dich-vu.html#lap-dat">Lắp đặt trọn gói</a></li>
      <li><a href="dich-vu.html#sua-chua">Sửa chữa, cải tạo</a></li>
      <li><a href="dich-vu.html#bao-tri">Bảo trì định kỳ</a></li>
      <li><a href="du-an.html">Công trình đã làm</a></li>
    </ul></div>
    <div><h2>Hỗ trợ</h2><ul>
      <li><a href="bao-gia.html">Yêu cầu báo giá</a></li>
      <li><a href="du-toan.html">Dự toán kinh phí</a></li>
      <li><a href="blog.html">Kiến thức thang máy</a></li>
      <li><a href="phan-hoi.html">Gửi phản hồi</a></li>
    </ul></div>
    <div><h2>Liên hệ</h2><ul class="footer-contact">
      <li>${icon("pin")}<span>${esc(C.address)}</span></li>
      <li>${icon("phone")}<span class="phone-pair"><a href="${tel(0)}">${esc(C.phones[0].label)}</a><a href="${tel(1)}">${esc(C.phones[1].label)}</a></span></li>
      <li>${icon("mail")}<a href="mailto:${C.email}">${esc(C.email)}</a></li>
      <li>${icon("message")}<a href="${C.zalo}" target="_blank" rel="noopener">Nhắn Zalo<span class="sr-only"> (mở tab mới)</span></a></li>
      ${C.hours ? `<li>${icon("clock")}<span>${esc(C.hours)}</span></li>` : ""}
    </ul></div>
  </div>
  <div class="footer-base">
    <span>© ${new Date().getFullYear()} ${esc(C.name)}. ${esc(C.slogan)}.</span>
    <a href="chinh-sach-bao-mat.html">Chính sách bảo mật</a>
  </div>
</div></footer>
<div class="fab-stack">
  <a class="fab fab--zalo" href="${C.zalo}" target="_blank" rel="noopener" aria-label="Nhắn Zalo (mở tab mới)">Zalo</a>
  <a class="fab fab--msg" href="${C.messenger}" target="_blank" rel="noopener" aria-label="Nhắn Messenger (mở tab mới)">${icon("message")}</a>
  <a class="fab fab--call" href="${tel()}" aria-label="Gọi ${esc(C.phones[0].label)}">${icon("phone")}</a>
</div>
<div class="mobile-bar">
  <a class="btn btn--brand" href="${tel()}">${icon("phone")}Gọi ngay</a>
  <a class="btn btn--zalo" href="${C.zalo}" target="_blank" rel="noopener">Zalo<span class="sr-only"> (mở tab mới)</span></a>
  <a class="btn btn--gold" href="bao-gia.html">Nhận báo giá</a>
</div>`;
  }

  /* ---------- Shared renderers ---------- */
  const productCard = (p) => {
    const media = p.img
      ? `<img src="${p.img}" alt="${esc(p.name)} do Fuji ATS lắp đặt" loading="lazy" width="800" height="1000">`
      : `<span class="media-empty">${icon("box")}<span>Ảnh dòng thang này đang cập nhật</span></span>`;
    return `
<article class="product-card" id="sp-${p.id}">
  <div class="product-media">${media}<span class="badge">${esc(p.fit)}</span></div>
  <div class="product-body">
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.note)}</p>
    <dl class="spec-mini"><div><dt>Tải trọng</dt><dd>${esc(p.load)}</dd></div><div><dt>Điểm dừng</dt><dd>${esc(p.stops)}</dd></div></dl>
    <p class="price">Giá tham khảo từ <strong>${esc(p.ref.replace("~", ""))}</strong><small>Báo giá chính thức sau khảo sát</small></p>
    <div class="card-actions"><a class="btn btn--sm" href="bao-gia.html?type=${p.id}">Nhận báo giá<span class="sr-only"> ${esc(p.name)}</span></a>
    <a class="link-arrow" href="du-toan.html?type=${p.id}">Dự toán<span class="sr-only"> ${esc(p.name)}</span>${icon("arrow")}</a></div>
  </div>
</article>`;
  };

  const serviceCard = (s) => `
<article class="service-card">
  <div class="card-head"><span class="icon-tile">${icon(s.icon)}</span><h3>${esc(s.title)}</h3></div>
  <p>${esc(s.desc)}</p>
  <a class="link-arrow" href="dich-vu.html#${s.id}">Xem chi tiết<span class="sr-only">: ${esc(s.title)}</span>${icon("arrow")}</a>
</article>`;

  const photoCard = (p) => `
<figure class="photo" data-cat="${p.cat}">
  <button type="button" class="photo-btn" data-full="${p.image}" data-cap="${esc(p.title)}" aria-label="Phóng to ảnh: ${esc(p.title)}">
    <img src="${p.image}" alt="${esc(p.title)}" loading="lazy" width="800" height="1000">
    <span class="photo-zoom" aria-hidden="true">${icon("zoom")}</span>
  </button>
  <figcaption>${esc(p.title)}</figcaption>
</figure>`;

  function setupLightbox() {
    if (!$(".photo-btn")) return;
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Xem ảnh");
    dlg.innerHTML = `<button type="button" class="icon-btn lightbox-close"><span class="sr-only">Đóng ảnh</span>${icon("close")}</button><figure><img alt=""><figcaption></figcaption></figure>`;
    document.body.appendChild(dlg);
    let opener = null;
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".photo-btn"); if (!b) return;
      opener = b;
      $("img", dlg).src = b.dataset.full; $("img", dlg).alt = b.dataset.cap;
      $("figcaption", dlg).textContent = b.dataset.cap;
      dlg.showModal();
    });
    $(".lightbox-close", dlg).addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => opener && opener.focus());
  }

  const productRows = (list, withPrice) => list.map((p) => `
<tr>
  <th scope="row">${esc(p.name)}<span class="note">${esc(p.note)}</span></th>
  <td data-label="Phù hợp">${esc(p.fit)}</td>
  <td data-label="Tải trọng">${esc(p.load)}</td>
  <td data-label="Điểm dừng">${esc(p.stops)}</td>
  <td data-label="Tốc độ">${esc(p.speed)}</td>
  ${withPrice ? `<td data-label="Giá tham khảo">${esc(p.ref)}</td>` : ""}
  <td class="cell-action"><a class="link-arrow" href="du-toan.html?type=${p.id}">Dự toán<span class="sr-only"> ${esc(p.name)}</span>${icon("arrow")}</a></td>
</tr>`).join("");

  const steps = () => D.process.map(([t, d]) => `<li><span class="step-num" aria-hidden="true"></span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("");

  const postRows = (list) => list.map((p) => `
<li class="post-card">
  <div class="post-thumb">${p.img ? `<img src="${p.img}" alt="" loading="lazy" width="640" height="400">` : ""}</div>
  <div class="post-body">
    <h3><a href="bai-viet.html?slug=${p.slug}">${esc(p.title)}</a></h3>
    <p>${esc(p.excerpt)}</p>
    <div class="post-foot"><span class="tag">${esc(p.cat)}</span><time datetime="${p.date}">${fmtDate(p.date)}</time></div>
  </div>
</li>`).join("");

  /* ---------- Accessible form validation ---------- */
  function fieldMsg(el) {
    if (el.type === "radio") {
      const fs = el.closest("fieldset");
      return el.form.querySelector(`input[name="${el.name}"]:checked`) ? "" : (fs.dataset.msg || "Vui lòng chọn một mục");
    }
    if (el.type === "checkbox") return el.hasAttribute("data-required") && !el.checked ? (el.dataset.msg || "Vui lòng đánh dấu mục này") : "";
    const v = el.value.trim();
    if (el.hasAttribute("data-required") && !v) return el.dataset.msg || "Vui lòng điền mục này";
    if (v && el.type === "tel" && !/^(\+?84|0)\d{9,10}$/.test(v.replace(/[\s.-]/g, ""))) return "Số điện thoại chưa đúng, ví dụ 0942 439 222";
    if (v && el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email chưa đúng định dạng, ví dụ ten@gmail.com";
    if (v && el.type === "number") {
      const n = Number(v);
      if (!Number.isInteger(n) || n < Number(el.min) || n > Number(el.max)) return `Số tầng cần là số nguyên từ ${el.min} đến ${el.max}`;
    }
    return "";
  }
  function showErr(el, msg) {
    const wrap = el.closest(".field");
    const err = $(".field-error", wrap);
    wrap.classList.toggle("is-invalid", !!msg);
    const targets = el.type === "radio" ? $$(`input[name="${el.name}"]`, el.form) : [el];
    targets.forEach((t) => (msg ? t.setAttribute("aria-invalid", "true") : t.removeAttribute("aria-invalid")));
    err.hidden = !msg;
    err.innerHTML = msg ? `${icon("alert")}<span>${esc(msg)}</span>` : "";
  }
  function formData(form) {
    const o = {};
    new FormData(form).forEach((v, k) => { o[k] = o[k] ? o[k] + ", " + v : v; });
    return o;
  }
  function setupForm(form, onValid) {
    form.noValidate = true;
    const controls = () => {
      const seen = new Set();
      return $$("input, select, textarea", form).filter((el) => {
        const f = el.closest(".field");
        if (!f || !$(".field-error", f)) return false;
        if (el.type === "radio") { if (seen.has(el.name)) return false; seen.add(el.name); }
        return true;
      });
    };
    form.addEventListener("focusout", (e) => {
      const el = e.target;
      if (!el.matches("input, select, textarea") || el.type === "radio" || el.type === "checkbox" || !el.closest(".field")?.querySelector(".field-error")) return;
      if (el.value.trim() || el.dataset.touched) { el.dataset.touched = "1"; showErr(el, fieldMsg(el)); }
    });
    form.addEventListener("input", (e) => {
      const el = e.target;
      if (el.closest(".field")?.classList.contains("is-invalid")) showErr(el, fieldMsg(el));
    });
    form.addEventListener("change", (e) => {
      const el = e.target;
      if ((el.type === "radio" || el.type === "checkbox") && el.closest(".field")?.classList.contains("is-invalid")) showErr(el, fieldMsg(el));
    });
    form.addEventListener("click", (e) => {
      const a = e.target.closest(".error-summary a");
      if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) { t.scrollIntoView({ block: "center" }); t.focus(); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sum = $(".error-summary", form);
      const bad = [];
      controls().forEach((el) => { const m = fieldMsg(el); showErr(el, m); if (m) bad.push([el, m]); });
      if (bad.length) {
        sum.hidden = false;
        sum.innerHTML = `<p class="error-summary__title" tabindex="-1">Có ${bad.length} mục cần sửa trước khi gửi</p><ul>${bad.map(([el, m]) => `<li><a href="#${el.id}">${esc(m)}</a></li>`).join("")}</ul>`;
        $(".error-summary__title", sum).focus();
        return;
      }
      sum.hidden = true; sum.innerHTML = "";
      if (form.getAttribute("aria-busy") === "true") return;
      const btn = $("button[type=submit]", form);
      const label = btn.textContent;
      form.setAttribute("aria-busy", "true");
      btn.disabled = true; btn.textContent = "Đang gửi…";
      Promise.resolve(onValid(formData(form))).finally(() => {
        form.removeAttribute("aria-busy");
        btn.disabled = false; btn.textContent = label;
      });
    });
  }

  /* ---------- Gửi form tới máy chủ ---------- */
  const TURNSTILE_TEST_KEY = "1x00000000000000000000AA";
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const siteKey = isLocal ? TURNSTILE_TEST_KEY : C.turnstileSiteKey;
  const widgets = new WeakMap();

  /* Thêm ô chống spam (ẩn với người dùng) và Turnstile vào form. Không có site key thì form dùng email như trước. */
  function protectForm(form) {
    form.insertAdjacentHTML("afterbegin", '<div class="hp-field" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>');
    if (!siteKey) return;
    const box = document.createElement("div");
    box.className = "turnstile-box";
    $("button[type=submit]", form).parentElement.before(box);
    const render = () => widgets.set(form, window.turnstile.render(box, {
      sitekey: siteKey, appearance: "interaction-only", language: "vi", "response-field": false
    }));
    if (window.turnstile) return render();
    (window.__tsQueue = window.__tsQueue || []).push(render);
    if (!$("script[data-turnstile]")) {
      window.__tsReady = () => window.__tsQueue.splice(0).forEach((f) => f());
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__tsReady";
      s.async = true; s.defer = true; s.dataset.turnstile = "";
      document.head.appendChild(s);
    }
  }

  /* Chờ token Turnstile tối đa 8 giây. */
  async function turnstileToken(form) {
    const id = widgets.get(form);
    if (id === undefined || !window.turnstile) return "";
    for (let i = 0; i < 40; i++) {
      const t = window.turnstile.getResponse(id);
      if (t) return t;
      await new Promise((r) => setTimeout(r, 200));
    }
    return "";
  }

  /* Trả { ok, code } khi máy chủ đã lưu; { errors } khi dữ liệu sai; { limited } khi gửi quá nhiều; null khi không gửi được. */
  async function submitRequest(form, type, data) {
    if (!siteKey) return null;
    const { website, ...rest } = data;
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...rest, website: website || "", type, turnstile: await turnstileToken(form) })
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.code) return { ok: true, code: out.code };
      if (res.status === 422 && out.errors) return { errors: out.errors };
      if (res.status === 429) return { limited: true };
      return null;
    } catch {
      return null;
    } finally {
      const id = widgets.get(form);
      if (id !== undefined && window.turnstile) window.turnstile.reset(id);
    }
  }

  /* Hiện lỗi máy chủ trả về ngay cạnh trường tương ứng. */
  function showServerErrors(form, errors) {
    const sum = $(".error-summary", form);
    const items = Object.entries(errors).map(([k, m]) => {
      const el = form.elements[k];
      const first = el && (el.length && !el.tagName ? el[0] : el);
      if (first) showErr(first, m);
      return first?.id ? `<li><a href="#${first.id}">${esc(m)}</a></li>` : `<li>${esc(m)}</li>`;
    });
    sum.hidden = false;
    sum.innerHTML = `<p class="error-summary__title" tabindex="-1">Có ${items.length} mục cần sửa trước khi gửi</p><ul>${items.join("")}</ul>`;
    $(".error-summary__title", sum).focus();
  }

  const callBtn = () => `<a class="btn btn--secondary" href="${tel()}">${icon("phone")}Gọi ${esc(C.phones[0].label)}</a>`;
  const limitedHtml = () => `<div class="status status--info"><p><strong>Quý khách vừa gửi nhiều lần liên tiếp</strong></p>
<p>Vui lòng thử lại sau ít phút, hoặc gọi hotline để được hỗ trợ ngay.</p><div class="btn-row">${callBtn()}</div></div>`;

  /* Gửi form; lỗi kết nối thì chuyển sang email soạn sẵn. */
  async function deliver(form, type, data, box, { success, fallback }) {
    const r = await submitRequest(form, type, data);
    if (r?.errors) return showServerErrors(form, r.errors);
    if (r?.limited) return showResult(box, limitedHtml());
    showResult(box, r?.ok ? success(r.code) : fallback());
    form.reset();
  }
  function showResult(box, html) {
    box.innerHTML = html;
    box.hidden = false;
    const first = box.firstElementChild;
    if (first) { first.setAttribute("tabindex", "-1"); first.focus(); }
  }

  /* ---------- Pages ---------- */
  const pages = {
    home() {
      const P = D.products;
      $("#home-products").innerHTML = ["gia-dinh", "kinh", "tai-khach"].map((id) => productCard(P.find((p) => p.id === id))).join("") + `
<article class="product-card product-card--more">
  <div class="product-body">
    <h3>Thang tải hàng, bệnh viện, tải thực phẩm</h3>
    <p>Nhận cung cấp và lắp đặt theo tải trọng, kích thước và công năng của từng công trình.</p>
    <dl class="more-list">${P.filter((p) => !p.img).map((p) => `<div><dt>${esc(p.name)}</dt><dd>${esc(p.load)}</dd></div>`).join("")}</dl>
    <a class="btn btn--light btn--sm" href="san-pham.html">Xem tất cả sản phẩm</a>
  </div>
</article>`;
      const qf = $("#quick-form");
      if (qf) setupForm(qf, (d) => {
        handoff.put("fuji-quick", { name: String(d.name || "").slice(0, 80), phone: String(d.phone || "").slice(0, 20) });
        location.href = "bao-gia.html";
      });
      $("#home-services").innerHTML = D.services.map(serviceCard).join("");
      $("#home-handover").innerHTML = D.projects.filter((p) => p.cat !== "thi-cong").slice(0, 6).map(photoCard).join("");
      $("#home-site").innerHTML = D.projects.filter((p) => p.cat === "thi-cong").slice(0, 8).map(photoCard).join("");
      $("#home-process").innerHTML = D.process.map(([t]) => `<li>${esc(t)}</li>`).join("");
      $("#home-posts").innerHTML = D.posts.slice(0, 3).map((p) => `<li><a href="bai-viet.html?slug=${p.slug}">${esc(p.title)}</a><span class="caption">${esc(p.cat)} · ${p.read} phút đọc</span></li>`).join("");
    },

    products() {
      $("#product-cards").innerHTML = D.products.map(productCard).join("");
      $("#product-rows").innerHTML = productRows(D.products, true);
    },

    services() {
      $("#service-list").innerHTML = D.services.map((s, i) => `
<section id="${s.id}" class="service-block${i % 2 ? " service-block--flip" : ""}" aria-labelledby="${s.id}-h">
  <div class="service-photo"><img src="${s.img}" alt="Hình ảnh thực tế tại công trình của Fuji ATS" loading="lazy" width="800" height="600"></div>
  <div class="service-text">
    <span class="icon-tile">${icon(s.icon)}</span>
    <h2 id="${s.id}-h">${esc(s.title)}</h2><p class="lead">${esc(s.desc)}</p>
    <ul class="checks">${s.items.map((t) => `<li>${icon("check")}<span>${esc(t)}</span></li>`).join("")}</ul>
    <div class="btn-row"><a class="btn btn--gold" href="bao-gia.html?service=${s.id}">Yêu cầu tư vấn</a>
    <a class="btn btn--outline" href="${tel()}">${icon("phone")}Gọi ${esc(C.phones[0].label)}</a></div>
  </div>
</section>`).join("");
      $("#service-process").innerHTML = steps();
    },

    calculator() {
      const P = D.pricing;
      const form = $("#calc-form");
      const choices = (name, obj, sel, type = "radio") => Object.entries(obj).map(([k, v]) =>
        `<label class="choice"><input type="${type}" name="${name}" value="${k}"${(type === "radio" ? k === sel : sel.includes(k)) ? " checked" : ""}><span>${esc(v.name)}${v.sub ? `<small>${esc(v.sub)}</small>` : ""}${v.add ? `<small>+${v.add} triệu</small>` : ""}</span></label>`).join("");
      const typeParam = new URLSearchParams(location.search).get("type");
      const startType = P.types[typeParam] ? typeParam : "gia-dinh";
      $("#c-type").innerHTML = choices("type", Object.fromEntries(Object.entries(P.types).map(([k, v]) => [k, { name: v.name, sub: v.speed }])), startType);
      $("#c-origin").innerHTML = choices("origin", P.origins, "lien-doanh");
      $("#c-machine").innerHTML = choices("machine", P.machine, "khong-phong-may");
      $("#c-shaft").innerHTML = choices("shaft", P.shaft, "san-co");
      $("#c-extras").innerHTML = choices("extras", P.extras, ["ard"], "checkbox");
      $("#c-cabin").innerHTML = Object.entries(P.cabin).map(([k, v]) => `<option value="${k}">${esc(v.name)}${v.add ? ` (+${v.add} triệu)` : ""}</option>`).join("");
      $("#c-door").innerHTML = Object.entries(P.door).map(([k, v]) => `<option value="${k}">${esc(v.name)}${v.perStop ? ` (+${v.perStop} triệu mỗi cửa)` : ""}</option>`).join("");
      $("#c-region").innerHTML = Object.entries(P.regions).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join("");

      const capSel = $("#c-cap"), stopsEl = $("#c-stops");
      function fillCaps() {
        const t = P.types[form.type.value];
        const prev = Number(capSel.value);
        capSel.innerHTML = t.caps.map((c) => `<option value="${c}">${c.toLocaleString("vi-VN")} kg</option>`).join("");
        capSel.value = t.caps.includes(prev) ? prev : t.baseCap;
        stopsEl.max = form.type.value === "gia-dinh" ? 8 : form.type.value === "thuc-pham" ? 6 : 30;
        if (Number(stopsEl.value) > Number(stopsEl.max)) stopsEl.value = stopsEl.max;
        $("#c-stops-max").textContent = stopsEl.max;
      }
      function compute() {
        const t = P.types[form.type.value];
        const stops = Number(stopsEl.value);
        $("#c-stops-val").textContent = stops;
        stopsEl.setAttribute("aria-valuetext", `${stops} điểm dừng`);
        const cap = Number(capSel.value);
        const lines = [[`${t.name}, ${cap.toLocaleString("vi-VN")} kg, 5 điểm dừng`, t.base]];
        const capAdj = ((cap - t.baseCap) / 100) * t.perCap100;
        if (capAdj) lines.push(["Điều chỉnh tải trọng", capAdj]);
        const stopAdj = (stops - 5) * t.perStop;
        if (stopAdj) lines.push([`${stops > 5 ? "Thêm" : "Bớt"} ${Math.abs(stops - 5)} điểm dừng`, stopAdj]);
        let equip = t.base + capAdj + stopAdj;
        const o = P.origins[form.origin.value], m = P.machine[form.machine.value];
        const oAdj = equip * (o.factor - 1);
        if (oAdj) lines.push([`Xuất xứ: ${o.name}`, oAdj]);
        equip += oAdj;
        const mAdj = equip * (m.factor - 1);
        if (mAdj) lines.push([m.name, mAdj]);
        const cab = P.cabin[$("#c-cabin").value];
        if (cab.add) lines.push([`Cabin ${cab.name.toLowerCase()}`, cab.add]);
        const door = P.door[$("#c-door").value];
        if (door.perStop) lines.push([`${door.name} × ${stops}`, door.perStop * stops]);
        const shaft = P.shaft[form.shaft.value];
        if (shaft.perStop) lines.push([`Khung thép, bao che × ${stops} tầng`, shaft.perStop * stops]);
        const extras = $$("input[name=extras]:checked", form).map((x) => P.extras[x.value]);
        extras.forEach((x) => lines.push([x.name, x.add]));
        let total = lines.reduce((s, l) => s + l[1], 0);
        const reg = P.regions[$("#c-region").value];
        if (reg.factor !== 1) { const r = total * (reg.factor - 1); lines.push([`Vận chuyển: ${reg.name}`, r]); total += r; }
        const lo = total * (1 - P.spread), hi = total * (1 + P.spread);
        $("#r-total").textContent = "≈ " + money(total);
        $("#r-range").textContent = `Khoảng ${money(lo)} – ${money(hi)}`;
        $("#r-lines").innerHTML = lines.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${v < 0 ? "−" : ""}${money(Math.abs(v))}</td></tr>`).join("");
        store.set("fuji-calc", {
          type: t.name, cap: cap + " kg", stops, origin: o.name, machine: m.name, cabin: cab.name, door: door.name,
          shaft: shaft.name, extras: extras.map((x) => x.name).join(", ") || "Không", region: reg.name,
          estimate: `${money(lo)} – ${money(hi)} (≈ ${money(total)})`
        });
      }
      form.addEventListener("change", (e) => { if (e.target.name === "type") fillCaps(); compute(); });
      form.addEventListener("input", compute);
      form.addEventListener("reset", () => setTimeout(() => { fillCaps(); compute(); }));
      fillCaps(); compute();
    },

    quote() {
      const form = $("#quote-form");
      const params = new URLSearchParams(location.search);
      const map = { "thiet-ke": "Khảo sát và thiết kế", "lap-dat": "Cung cấp và lắp đặt thang mới", "sua-chua": "Sửa chữa, cải tạo", "bao-tri": "Bảo trì định kỳ" };
      if (map[params.get("service")]) form.service.value = map[params.get("service")];
      const quick = handoff.take("fuji-quick");
      if (quick) { form.name.value = quick.name || ""; form.phone.value = quick.phone || ""; }
      const prod = D.products.find((p) => p.id === params.get("type"));
      if (prod) { form.service.value = map["lap-dat"]; form.note.value = `Quan tâm: ${prod.name}.`; }
      const calc = store.get("fuji-calc", null);
      if (params.get("from") === "calc" && calc) {
        form.service.value = map["lap-dat"];
        form.stops.value = calc.stops;
        const box = $("#calc-summary");
        box.hidden = false;
        box.innerHTML = `<p><strong>Cấu hình từ công cụ dự toán</strong></p><p>${esc(calc.type)} ${esc(calc.cap)}, ${calc.stops} điểm dừng, ${esc(calc.origin)}, ${esc(calc.machine)}, cabin ${esc(calc.cabin)}. Dự toán tham khảo: ${esc(calc.estimate)}.</p>`;
        form.note.value = `Cấu hình dự toán: ${calc.type} ${calc.cap}, ${calc.stops} điểm dừng, ${calc.origin}, ${calc.machine}, cabin ${calc.cabin}, ${calc.door}, ${calc.shaft}; tùy chọn: ${calc.extras}; khu vực: ${calc.region}. Dự toán tham khảo: ${calc.estimate}.`;
      }
      protectForm(form);
      setupForm(form, (d) => deliver(form, "quote", d, $("#quote-result"), {
        success: (code) => `<div class="status"><p><strong>Fuji ATS đã nhận yêu cầu ${esc(code)}</strong></p>
<p>Nhân viên sẽ gọi lại theo số ${esc(d.phone)} để hẹn khảo sát. Cần tư vấn gấp, quý khách gọi hotline.</p>
<div class="btn-row">${callBtn()}</div></div>`,
        fallback: () => {
          const code = "FA" + Date.now().toString(36).toUpperCase().slice(-6);
          const body = `Mã yêu cầu: ${code}\nHọ tên: ${d.name}\nĐiện thoại: ${d.phone}\nLoại công trình: ${d.building}\nNhu cầu: ${d.service}\nSố tầng: ${d.stops || "-"}\nGhi chú: ${d.note || "-"}`;
          return `<div class="status status--info"><p><strong>Chưa gửi được yêu cầu qua website</strong></p>
<p>Quý khách bấm “Gửi qua email” (nội dung đã soạn sẵn) để gửi yêu cầu ${code}, hoặc gọi hotline để được tư vấn ngay.</p>
<div class="btn-row"><a class="btn" href="${mailto("Yêu cầu báo giá thang máy - " + code, body)}">${icon("mail")}Gửi qua email</a>
${callBtn()}</div></div>`;
        }
      }));
    },

    gallery() {
      const grid = $("#gallery");
      grid.innerHTML = D.projects.map(photoCard).join("");
      const filters = $("#filters");
      filters.innerHTML = D.projectCats.map(([k, n], i) => `<button type="button" class="chip-btn" data-f="${k}" aria-pressed="${i === 0}">${esc(n)}</button>`).join("");
      const count = () => `Đang hiển thị ${$$(".photo:not([hidden])", grid).length} ảnh`;
      $("#gallery-count").textContent = count();
      filters.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        $$("button", filters).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        $$(".photo", grid).forEach((it) => { it.hidden = b.dataset.f !== "all" && it.dataset.cat !== b.dataset.f; });
        $("#gallery-count").textContent = count();
      });
    },

    blog() {
      const list = $("#post-list"), q = $("#post-search"), cats = $("#post-cats"), count = $("#post-count");
      const names = ["Tất cả", ...new Set(D.posts.map((p) => p.cat))];
      let cat = "Tất cả";
      cats.innerHTML = names.map((c, i) => `<button type="button" class="chip-btn" data-c="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join("");
      function draw() {
        const term = q.value.trim().toLowerCase();
        const res = D.posts.filter((p) => (cat === "Tất cả" || p.cat === cat) && (!term || (p.title + " " + p.excerpt).toLowerCase().includes(term)));
        list.innerHTML = res.length ? postRows(res) : '<li><p>Không tìm thấy bài viết phù hợp. Thử từ khóa khác hoặc chọn “Tất cả”.</p></li>';
        count.textContent = `${res.length} bài viết`;
      }
      cats.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        cat = b.dataset.c;
        $$("button", cats).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        draw();
      });
      q.addEventListener("input", draw);
      draw();
    },

    post() {
      const slug = new URLSearchParams(location.search).get("slug");
      const p = D.posts.find((x) => x.slug === slug);
      if (!p) {
        $("#post-title").textContent = "Không tìm thấy bài viết";
        $("#post-body").innerHTML = '<p>Bài viết không tồn tại hoặc đã đổi địa chỉ. <a href="blog.html">Quay lại blog</a>.</p>';
        return;
      }
      document.title = p.title + " | Thang Máy Fuji ATS";
      $("#post-title").textContent = p.title;
      $("#post-crumb").textContent = p.title;
      $("#post-meta").innerHTML = `<span>${esc(p.cat)}</span><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${p.read} phút đọc</span>`;
      $("#post-body").innerHTML = (p.img ? `<figure class="post-cover"><img src="${p.img}" alt="${esc(p.title)}" width="1200" height="675"></figure>` : "") + p.body;
      $("#related").innerHTML = postRows(D.posts.filter((x) => x.slug !== slug).slice(0, 3));
    },

    feedback() {
      const labels = { 5: "Rất hài lòng", 4: "Hài lòng", 3: "Bình thường", 2: "Chưa hài lòng", 1: "Không hài lòng" };
      const list = $("#review-list");
      list.innerHTML = `<div class="empty"><h2>Chưa có đánh giá được công bố</h2>
<p class="muted">Fuji ATS sẽ đăng phản hồi của khách hàng khi có sự đồng ý. Quý khách có thể là người đầu tiên chia sẻ trải nghiệm.</p>
<a class="link-arrow" href="${C.facebook}" target="_blank" rel="noopener">Xem trang Facebook<span class="sr-only"> (mở tab mới)</span>${icon("external")}</a></div>`;
      if (siteKey) fetch("/api/reviews").then((r) => (r.ok ? r.json() : null)).then((out) => {
        if (!out?.reviews?.length) return;
        list.innerHTML = `<div><h2 class="reviews-title">Khách hàng nói về Fuji ATS</h2><ul class="review-list">${out.reviews.map((r) => `
<li><p class="review-level">${esc(labels[r.rating] || "")}</p><blockquote>${esc(r.text)}</blockquote>
<p class="caption">${esc(r.name)}${r.role ? `, ${esc(r.role)}` : ""} · <time datetime="${esc(r.date)}">${fmtDate(r.date)}</time></p></li>`).join("")}</ul></div>`;
      }).catch(() => { /* giữ khối trống */ });
      const form = $("#review-form");
      protectForm(form);
      setupForm(form, (d) => deliver(form, "feedback", d, $("#review-result"), {
        success: () => `<div class="status"><p><strong>Fuji ATS đã nhận phản hồi của quý khách</strong></p>
<p>Cảm ơn quý khách đã dành thời gian chia sẻ.${d.publish_consent ? " Phản hồi sẽ được đăng lên trang này sau khi Fuji ATS xem xét." : ""}</p></div>`,
        fallback: () => `<div class="status status--info"><p><strong>Chưa gửi được phản hồi qua website</strong></p>
<p>Quý khách bấm “Gửi qua email” (nội dung đã soạn sẵn) để Fuji ATS nhận được phản hồi.</p>
<div class="btn-row"><a class="btn" href="${mailto("Phản hồi khách hàng - " + d.name, `${d.name} (${d.role || "-"})\nMức độ hài lòng: ${labels[Number(d.rating)] || "-"}\n${d.text}`)}">${icon("mail")}Gửi qua email</a></div></div>`
      }));
    },

    contact() {
      $("#map").src = "https://maps.google.com/maps?q=" + encodeURIComponent(C.mapQuery) + "&z=16&output=embed";
      const form = $("#contact-form");
      protectForm(form);
      setupForm(form, (d) => deliver(form, "contact", d, $("#contact-result"), {
        success: (code) => `<div class="status"><p><strong>Fuji ATS đã nhận tin nhắn ${esc(code)}</strong></p>
<p>Nhân viên sẽ liên hệ lại theo số ${esc(d.phone)}. Cần hỗ trợ gấp, quý khách gọi hotline.</p>
<div class="btn-row">${callBtn()}</div></div>`,
        fallback: () => {
          const body = `Họ tên: ${d.name}\nĐiện thoại: ${d.phone}\nEmail: ${d.email || "-"}\nChủ đề: ${d.topic}\n\n${d.message}`;
          return `<div class="status status--info"><p><strong>Chưa gửi được tin nhắn qua website</strong></p>
<p>Quý khách bấm “Gửi qua email” (nội dung đã soạn sẵn) để gửi tin nhắn, hoặc gọi hotline để được hỗ trợ ngay.</p>
<div class="btn-row"><a class="btn" href="${mailto("[Website] " + d.topic + " - " + d.name, body)}">${icon("mail")}Gửi qua email</a>
${callBtn()}</div></div>`;
        }
      }));
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderLayout();
    const page = document.body.dataset.page;
    if (pages[page]) pages[page]();
    setupLightbox();
  });
})();
