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
      <li><a href="du-toan.html">Kiểm tra hố thang, dự toán</a></li>
      <li><a href="blog.html">Kiến thức thang máy</a></li>
      <li><a href="chuan-bi-ho-thang.html">Chuẩn bị hố thang</a></li>
      <li><a href="tra-cuu.html">Tra cứu công trình</a></li>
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
      const T = D.terms;
      if (T && $("#terms-timeline")) {
        $("#terms-timeline").innerHTML = T.timeline.map((x) => `<li><span>${esc(x.step)}</span><span class="days">${x.days ? `khoảng ${x.days} ngày` : "theo từng công trình"}</span></li>`).join("");
        $("#terms-payments").innerHTML = T.payments.map((x) => `<li><span><strong>${esc(x.name)}</strong><br><span class="caption">${esc(x.when)}</span></span><span class="days">${x.pct ? x.pct + "%" : "theo hợp đồng"}</span></li>`).join("");
        $("#terms-warranty").textContent = T.warrantyYears
          ? `Bảo hành ${T.warrantyYears} năm kể từ ngày bàn giao${T.maintVisitsPerMonth ? `, bảo trì định kỳ ${T.maintVisitsPerMonth} lần mỗi tháng trong thời gian bảo hành` : ""}. Hết bảo hành, quý khách có thể ký hợp đồng bảo trì hằng năm.`
          : "Thời gian bảo hành, số lần bảo trì định kỳ và phí bảo trì sau bảo hành được ghi rõ trong hợp đồng. Fuji ATS lập lịch bảo trì ngay khi bàn giao.";
      }
    },

    calculator() {
      const P = D.pricing, M = D.materials, SC = D.shaft;
      const form = $("#calc-form"), sform = $("#shaft-form");
      const KEY = "fuji-tool";
      const saved = store.get(KEY, {}) || {};
      const st = { shaft: null, optId: saved.optId || null, shaftIn: saved.shaftIn || null };
      const plus = (v) => {
        const parts = [];
        if (v.add) parts.push(`+${v.add} triệu`);
        if (v.perStop) parts.push(`+${v.perStop} triệu mỗi điểm dừng`);
        return parts.length ? `<small>${parts.join(", ")}</small>` : "";
      };
      const choices = (name, obj, sel, type = "radio", swatch = "", price = true) => Object.entries(obj).map(([k, v]) =>
        `<label class="choice${swatch ? " choice--swatch" : ""}"><input type="${type}" name="${name}" value="${k}"${(type === "radio" ? k === sel : sel.includes(k)) ? " checked" : ""}>${swatch ? `<i class="sw sw--${swatch}-${k}" aria-hidden="true"></i>` : ""}<span>${esc(v.name)}${v.sub ? `<small>${esc(v.sub)}</small>` : ""}${price ? plus(v) : ""}</span></label>`).join("");
      const options = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === sel ? " selected" : ""}>${esc(v.name)}${v.add ? ` (+${v.add} triệu)` : ""}${v.perStop ? ` (+${v.perStop} triệu mỗi điểm dừng)` : ""}</option>`).join("");

      const c0 = saved.calc || {};
      const urlType = new URLSearchParams(location.search).get("type");
      const pick = (obj, k, def) => (k && obj[k] ? k : def);
      $("#c-type").innerHTML = choices("type", P.types, pick(P.types, urlType, pick(P.types, c0.type, "gia-dinh")), "radio", "", false);
      $("#c-origin").innerHTML = choices("origin", P.origins, pick(P.origins, c0.origin, "lien-doanh"));
      $("#c-machine").innerHTML = choices("machine", P.machine, pick(P.machine, c0.machine, "khong-phong-may"));
      $("#c-shaft").innerHTML = choices("shaft", P.shaft, pick(P.shaft, c0.shaft, "san-co"));
      $("#c-doortype").innerHTML = choices("doortype", P.doorType, pick(P.doorType, c0.doortype, "co2"));
      $("#c-frame").innerHTML = options(P.frame, pick(P.frame, c0.frame, "narrow"));
      $("#c-cw").innerHTML = options(P.counterweight, pick(P.counterweight, c0.cw, "concrete"));
      for (const g of ["wall", "wallPattern", "ceiling", "floor", "floorLayout"]) {
        $("#m-" + g).innerHTML = choices(g, M[g], pick(M[g], c0[g], Object.keys(M[g])[0]), "radio", g);
      }
      $("#c-door").innerHTML = options(P.door, pick(P.door, c0.door, "inox"));
      $("#m-handrail").innerHTML = options(M.handrail, pick(M.handrail, c0.handrail, "inox"));
      $("#c-extras").innerHTML = choices("extras", P.extras, Array.isArray(c0.extras) ? c0.extras : ["ard"], "checkbox");
      $("#c-region").innerHTML = options(P.regions, pick(P.regions, c0.region, "ha-noi"));

      const capSel = $("#c-cap"), stopsEl = $("#c-stops");
      const val = (n) => (form.elements[n]?.value ?? "");
      const values = () => ({
        type: val("type"), cap: Number(capSel.value), stops: Number(stopsEl.value), origin: val("origin"), machine: val("machine"),
        shaft: val("shaft"), doortype: val("doortype"), frame: $("#c-frame").value, cw: $("#c-cw").value,
        wall: val("wall"), wallPattern: val("wallPattern"), ceiling: val("ceiling"), floor: val("floor"), floorLayout: val("floorLayout"),
        door: $("#c-door").value, handrail: $("#m-handrail").value,
        extras: $$("input[name=extras]:checked", form).map((x) => x.value), region: $("#c-region").value
      });
      const setRadio = (name, v) => { const el = $$(`input[name="${name}"]`, form).find((x) => x.value === v); if (el) el.checked = true; };
      const typeSpeed = (t) => { const m = String(t.speed).match(/[\d,]+(?=\s*m\/s)/); return m ? parseFloat(m[0].replace(",", ".")) : 1; };
      const option = () => st.shaft?.ok ? st.shaft.options.find((o) => o.id === st.optId) || st.shaft.options[0] : null;

      function fillCaps(prefer) {
        const t = P.types[val("type")];
        const prev = prefer || Number(capSel.value) || c0.cap;
        capSel.innerHTML = t.caps.map((c) => `<option value="${c}">${c.toLocaleString("vi-VN")} kg</option>`).join("");
        capSel.value = t.caps.includes(prev) ? prev : t.baseCap;
        stopsEl.max = val("type") === "gia-dinh" ? 8 : val("type") === "thuc-pham" ? 6 : 30;
        if (Number(stopsEl.value) > Number(stopsEl.max)) stopsEl.value = stopsEl.max;
        $("#c-stops-max").textContent = stopsEl.max;
      }

      function capHint() {
        const o = option(), hint = $("#c-cap-hint");
        hint.classList.remove("hint--warn");
        if (!o) { hint.textContent = ""; return; }
        const cap = Number(capSel.value);
        if (cap < o.load) {
          hint.classList.add("hint--warn");
          hint.textContent = `Cabin ${o.area.toLocaleString("vi-VN")} m² cần tải định mức từ ${o.load.toLocaleString("vi-VN")} kg trở lên. Tải đã chọn nhỏ hơn.`;
        } else hint.textContent = `Theo diện tích cabin ${o.area.toLocaleString("vi-VN")} m²: tải tối thiểu ${o.load.toLocaleString("vi-VN")} kg (${o.persons} người).`;
      }

      const selFor = (v) => ({
        ...v, wallName: M.wall[v.wall]?.name, floorName: M.floor[v.floor]?.name,
        door: v.door === "vang" ? "vang" : v.door === "kinh" ? "kinh" : "soc"
      });

      function preview(v) {
        const o = option();
        const dims = o ? { cabW: o.cabW, cabD: o.cabD } : {};
        const sel = selFor(v);
        $("#pv-cabin").innerHTML = window.FujiCabin.cabin(sel, dims);
        $("#pv-floor").innerHTML = window.FujiCabin.floorPlan(sel, dims);
        const rows = [
          ["Vách", M.wall[v.wall].name], ["Hoa văn", M.wallPattern[v.wallPattern].name], ["Trần", M.ceiling[v.ceiling].name],
          ["Sàn", `${M.floor[v.floor].name}, ${M.floorLayout[v.floorLayout].name.toLowerCase()}`], ["Cửa tầng", P.door[v.door].name],
          o && ["Cabin", `${o.cabW.toLocaleString("vi-VN")} × ${o.cabD.toLocaleString("vi-VN")} mm`]
        ].filter(Boolean);
        $("#pv-list").innerHTML = rows.map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join("");
      }

      function estimate(v) {
        const t = P.types[v.type], stops = v.stops, cap = v.cap;
        const lines = [[`${t.name}, ${cap.toLocaleString("vi-VN")} kg, 5 điểm dừng`, t.base]];
        const capAdj = ((cap - t.baseCap) / 100) * t.perCap100;
        if (capAdj) lines.push(["Điều chỉnh tải trọng", capAdj]);
        const stopAdj = (stops - 5) * t.perStop;
        if (stopAdj) lines.push([`${stops > 5 ? "Thêm" : "Bớt"} ${Math.abs(stops - 5)} điểm dừng`, stopAdj]);
        let equip = t.base + capAdj + stopAdj;
        const o = P.origins[v.origin], m = P.machine[v.machine];
        const oAdj = equip * (o.factor - 1);
        if (oAdj) lines.push([`Xuất xứ: ${o.name}`, oAdj]);
        equip += oAdj;
        const mAdj = equip * (m.factor - 1);
        if (mAdj) lines.push([m.name, mAdj]);
        const perStop = (obj, k, label) => { const x = obj[k]; if (x?.perStop) lines.push([`${label || x.name} × ${stops}`, x.perStop * stops]); };
        perStop(P.doorType, v.doortype, "Cửa " + P.doorType[v.doortype].name.toLowerCase());
        perStop(P.frame, v.frame);
        perStop(P.counterweight, v.cw);
        perStop(P.door, v.door);
        perStop(P.shaft, v.shaft, "Khung thép, bao che");
        for (const [g, label] of [["wall", "Vách"], ["wallPattern", "Hoa văn vách"], ["ceiling", "Trần"], ["floor", "Sàn"], ["floorLayout", "Kiểu lát sàn"], ["handrail", ""]]) {
          const x = M[g][v[g]];
          if (x?.add) lines.push([label ? `${label}: ${x.name.toLowerCase()}` : x.name, x.add]);
        }
        v.extras.forEach((k) => P.extras[k] && lines.push([P.extras[k].name, P.extras[k].add]));
        let total = lines.reduce((s, l) => s + l[1], 0);
        const reg = P.regions[v.region];
        if (reg.factor !== 1) { const r = total * (reg.factor - 1); lines.push([`Vận chuyển: ${reg.name}`, r]); total += r; }
        return { lines, total, lo: total * (1 - P.spread), hi: total * (1 + P.spread) };
      }

      function shaftText() {
        const o = option(), r = st.shaft;
        if (!o) return "";
        return `Hố ${r.w.toLocaleString("vi-VN")} × ${r.d.toLocaleString("vi-VN")} mm (${r.kind === "glass" ? "khung thép kính" : "hố xây"}), cabin ${o.cabW.toLocaleString("vi-VN")} × ${o.cabD.toLocaleString("vi-VN")} mm, đối trọng ${o.cw === "rear" ? "sau" : "hông"}, cửa ${SC.door[o.door].name} rộng ${o.doorW.toLocaleString("vi-VN")} mm${r.pit ? `, PIT ${r.pit.toLocaleString("vi-VN")}` : ""}${r.oh ? `, OH ${r.oh.toLocaleString("vi-VN")}` : ""}`;
      }

      let last = null;
      function compute() {
        const v = values();
        $("#c-stops-val").textContent = v.stops;
        stopsEl.setAttribute("aria-valuetext", `${v.stops} điểm dừng`);
        const e = estimate(v);
        last = { v, e };
        $("#r-total").textContent = "≈ " + money(e.total);
        $("#pv-total").textContent = "≈ " + money(e.total);
        $("#r-range").textContent = `Khoảng ${money(e.lo)} – ${money(e.hi)}`;
        $("#r-lines").innerHTML = e.lines.map(([nm, x]) => `<tr><td>${esc(nm)}</td><td>${x < 0 ? "−" : ""}${money(Math.abs(x))}</td></tr>`).join("");
        const sh = shaftText();
        $("#r-shaft").textContent = sh ? "Theo hố thang: " + sh : "";
        capHint();
        preview(v);
        const t = P.types[v.type];
        const mat = `vách ${M.wall[v.wall].name.toLowerCase()} (${M.wallPattern[v.wallPattern].name.toLowerCase()}), trần ${M.ceiling[v.ceiling].name.toLowerCase()}, sàn ${M.floor[v.floor].name.toLowerCase()} ${M.floorLayout[v.floorLayout].name.toLowerCase()}, ${M.handrail[v.handrail].name.toLowerCase()}`;
        const o = option();
        store.set(KEY, { calc: v, shaftIn: st.shaftIn, optId: st.optId });
        store.set("fuji-calc", {
          type: t.name, cap: v.cap + " kg", stops: v.stops, origin: P.origins[v.origin].name, machine: P.machine[v.machine].name,
          cabin: M.wall[v.wall].name, door: P.door[v.door].name, doorType: P.doorType[v.doortype].name, frame: P.frame[v.frame].name,
          cw: P.counterweight[v.cw].name, shaft: P.shaft[v.shaft].name, materials: mat,
          extras: v.extras.map((k) => P.extras[k].name).join(", ") || "Không", region: P.regions[v.region].name,
          shaftText: sh, estimate: `${money(e.lo)} – ${money(e.hi)} (≈ ${money(e.total)})`,
          cfg: {
            type: v.type, cap: v.cap, stops: v.stops, origin: v.origin, machine: v.machine, doortype: v.doortype, frame: v.frame, cw: v.cw,
            wall: v.wall, wallPattern: v.wallPattern, ceiling: v.ceiling, floor: v.floor, floorLayout: v.floorLayout, door: v.door, handrail: v.handrail,
            ...(o ? { kind: st.shaft.kind, hoW: st.shaft.w, hoD: st.shaft.d, cabW: o.cabW, cabD: o.cabD, doorW: o.doorW, cwPos: o.cw, pit: st.shaft.pit, oh: st.shaft.oh, floorH: st.shaft.floorH } : {})
          }
        });
      }

      /* ---------- Bước 1: hố thang ---------- */
      const SF = { w: "#s-w", d: "#s-d", stops: "#s-stops", floorH: "#s-floorH", pit: "#s-pit", oh: "#s-oh" };
      function readShaft() {
        return { kind: sform.kind.value, w: $("#s-w").value, d: $("#s-d").value, stops: $("#s-stops").value, floorH: $("#s-floorH").value, pit: $("#s-pit").value, oh: $("#s-oh").value };
      }
      function drawShaft() {
        const out = $("#shaft-out"), r = st.shaft;
        if (!r?.ok) return;
        const o = option();
        const warn = r.warnings.length ? `<ul class="tool-warn">${r.warnings.map((w) => `<li class="${w.level === "high" ? "is-high" : ""}">${icon("alert")}<span>${esc(w.t)}</span></li>`).join("")}</ul>` : "";
        out.innerHTML = `
<div class="shaft-head"><h3>Có ${r.options.length} phương án cabin phù hợp</h3><p class="caption">Kết quả sơ bộ theo số đo quý khách nhập. Fuji ATS kiểm tra lại khi khảo sát.</p></div>
${warn}
<div class="shaft-draw">
  <figure><figcaption>Mặt bằng hố thang</figcaption>${window.FujiCabin.shaftPlan(r, o)}</figure>
  <figure><figcaption>Mặt cắt đứng</figcaption>${window.FujiCabin.shaftSection(r)}</figure>
</div>
<fieldset class="field opt-list"><legend>Chọn phương án để áp dụng vào dự toán</legend>
${r.options.map((x, i) => `<label class="choice opt"><input type="radio" name="opt" value="${x.id}"${x.id === o.id ? " checked" : ""}><span>
<b>Đối trọng ${x.cw === "rear" ? "sau" : "hông"}, cửa ${esc(SC.door[x.door].name)}${i === 0 ? '<em class="tag">Gợi ý</em>' : ""}</b>
<span class="opt-grid"><span>Cabin<strong>${x.cabW.toLocaleString("vi-VN")} × ${x.cabD.toLocaleString("vi-VN")} mm</strong></span><span>Diện tích<strong>${x.area.toLocaleString("vi-VN")} m²</strong></span><span>Tải tối thiểu<strong>${x.load.toLocaleString("vi-VN")} kg · ${x.persons} người</strong></span><span>Cửa rộng<strong>${x.doorW.toLocaleString("vi-VN")} mm</strong></span></span>
</span></label>`).join("")}
</fieldset>`;
      }
      function applyOption(scroll) {
        const o = option(); if (!o) return;
        setRadio("doortype", o.door);
        if (st.shaft.kind === "glass") setRadio("shaft", "khung-thep");
        const t = P.types[val("type")];
        const cap = t.caps.find((c) => c >= o.load) || t.caps[t.caps.length - 1];
        capSel.value = cap;
        const s = st.shaft.stops;
        if (s > Number(stopsEl.max)) stopsEl.max = Math.min(30, s);
        stopsEl.value = s;
        compute();
        if (scroll) drawShaft();
      }
      function runShaft(fromSubmit, apply = true) {
        const input = readShaft();
        const t = P.types[val("type")];
        const r = window.FujiShaft.analyze(SC, { ...input, stops: Number(input.stops), speed: typeSpeed(t) });
        Object.entries(SF).forEach(([k, sel]) => showErr($(sel), r.errors[k] || ""));
        st.shaftIn = input;
        if (!r.ok) {
          st.shaft = null;
          if (fromSubmit) { const first = Object.keys(r.errors)[0]; $(SF[first] || "#s-w").focus(); }
          $("#shaft-out").innerHTML = `<div class="empty"><h3>Chưa tính được phương án</h3><p class="muted">Quý khách sửa các mục báo lỗi bên trái rồi bấm “Kiểm tra hố thang”.</p></div>`;
          compute();
          return;
        }
        st.shaft = r;
        if (!r.options.some((o) => o.id === st.optId)) st.optId = r.options[0].id;
        drawShaft();
        if (apply) applyOption(); else compute();
      }
      sform.addEventListener("submit", (e) => { e.preventDefault(); sform.dataset.done = "1"; runShaft(true); });
      let tmr;
      sform.addEventListener("input", () => { if (!sform.dataset.done) return; clearTimeout(tmr); tmr = setTimeout(() => runShaft(false), 350); });
      sform.addEventListener("change", (e) => { if (e.target.name === "kind" && sform.dataset.done) runShaft(false); });
      $("#shaft-out").addEventListener("change", (e) => { if (e.target.name === "opt") { st.optId = e.target.value; applyOption(true); $(`input[name=opt][value="${st.optId}"]`).focus(); } });
      $("#tool-reset").addEventListener("click", () => { try { localStorage.removeItem(KEY); localStorage.removeItem("fuji-calc"); } catch { /* bỏ qua */ } location.href = "du-toan.html"; });

      /* ---------- Bước 2 ---------- */
      form.addEventListener("change", (e) => {
        if (e.target.name === "type") { fillCaps(); if (st.shaft) runShaft(false); }
        if (e.target.name === "stops") { $("#s-stops").value = stopsEl.value; if (st.shaft) runShaft(false); }
        compute();
      });
      form.addEventListener("input", (e) => { if (e.target === stopsEl) $("#s-stops").value = stopsEl.value; compute(); });

      /* Gợi ý phối vật liệu bằng AI (qua máy chủ, không gửi thông tin cá nhân). */
      if (siteKey) {
        $("#style-ai").hidden = false;
        const btn = $("#ai-go"), msg = $("#ai-msg"), inp = $("#ai-style");
        const run = async () => {
          const text = inp.value.trim();
          if (text.length < 3) { msg.textContent = "Quý khách nhập vài từ mô tả phong cách, ví dụ “hiện đại, tông xám”."; inp.focus(); return; }
          btn.disabled = true; btn.textContent = "Đang gợi ý…";
          try {
            const res = await fetch("/api/ai/style", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
            const out = await res.json().catch(() => ({}));
            if (!res.ok || !out.pick) throw new Error(out.error || "ai");
            for (const g of ["wall", "wallPattern", "ceiling", "floor", "floorLayout"]) if (M[g][out.pick[g]]) setRadio(g, out.pick[g]);
            if (P.door[out.pick.door]) $("#c-door").value = out.pick.door;
            if (M.handrail[out.pick.handrail]) $("#m-handrail").value = out.pick.handrail;
            compute();
            msg.textContent = out.reason ? "Gợi ý: " + out.reason : "Đã áp dụng gợi ý. Quý khách chỉnh lại nếu chưa ưng.";
          } catch (x) {
            msg.textContent = x.message === "rate-limited" ? "Quý khách vừa gợi ý nhiều lần. Vui lòng thử lại sau ít phút." : "Chưa gợi ý được lúc này. Quý khách tự chọn vật liệu bên dưới.";
          } finally { btn.disabled = false; btn.textContent = "Gợi ý phối"; }
        };
        btn.addEventListener("click", run);
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(); } });
      }

      /* ---------- In / PDF ---------- */
      $("#print-sheet-btn").addEventListener("click", () => {
        const { v, e } = last, o = option(), r = st.shaft;
        const sel = selFor(v), dims = o ? { cabW: o.cabW, cabD: o.cabD } : {};
        const rows = [
          ["Loại thang", `${P.types[v.type].name}, ${v.cap.toLocaleString("vi-VN")} kg, ${v.stops} điểm dừng`],
          ["Xuất xứ, kiểu thang", `${P.origins[v.origin].name}; ${P.machine[v.machine].name}`],
          ["Cửa", `${P.doorType[v.doortype].name}, ${P.door[v.door].name.toLowerCase()}, ${P.frame[v.frame].name.toLowerCase()}`],
          ["Đối trọng", P.counterweight[v.cw].name],
          ["Vật liệu cabin", `Vách ${M.wall[v.wall].name.toLowerCase()} (${M.wallPattern[v.wallPattern].name.toLowerCase()}); trần ${M.ceiling[v.ceiling].name.toLowerCase()}; sàn ${M.floor[v.floor].name.toLowerCase()}, ${M.floorLayout[v.floorLayout].name.toLowerCase()}; ${M.handrail[v.handrail].name.toLowerCase()}`],
          ["Tùy chọn", v.extras.map((k) => P.extras[k].name).join(", ") || "Không"],
          o && ["Hố thang", shaftText()]
        ].filter(Boolean);
        const today = new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
        $("#print-sheet").innerHTML = `
<header class="ps-head"><img src="assets/img/logo-mark.png" alt="" width="52" height="40"><div><strong>${esc(C.name)}</strong><span>${esc(C.address)} · ${esc(C.phones[0].label)} · ${esc(C.email)}</span></div></header>
<h1>Phương án sơ bộ và dự toán tham khảo</h1>
<p class="ps-date">Ngày lập: ${today}</p>
${o ? `<div class="ps-draw"><figure>${window.FujiCabin.shaftPlan(r, o)}<figcaption>Mặt bằng hố thang</figcaption></figure><figure>${window.FujiCabin.shaftSection(r)}<figcaption>Mặt cắt đứng</figcaption></figure></div>` : ""}
<div class="ps-draw ps-draw--cabin"><figure>${window.FujiCabin.cabin(sel, dims)}<figcaption>Cabin (minh họa)</figcaption></figure><figure>${window.FujiCabin.floorPlan(sel, dims)}<figcaption>Mặt sàn</figcaption></figure></div>
<table class="ps-table">${rows.map(([k, x]) => `<tr><th>${esc(k)}</th><td>${esc(x)}</td></tr>`).join("")}</table>
<table class="ps-table ps-cost">${e.lines.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x < 0 ? "−" : ""}${money(Math.abs(x))}</td></tr>`).join("")}<tr class="ps-total"><td>Dự toán tham khảo</td><td>≈ ${money(e.total)} (khoảng ${money(e.lo)} – ${money(e.hi)})</td></tr></table>
<p class="ps-note">Giá tham khảo, chờ Fuji ATS xác nhận; chưa gồm VAT và chi phí xây hố thang. Hình vẽ là minh họa sơ bộ. Phương án, tải trọng và giá chính thức do Fuji ATS chốt sau khảo sát.</p>`;
        window.print();
      });

      /* ---------- Khởi tạo ---------- */
      fillCaps(c0.cap);
      if (c0.stops) stopsEl.value = Math.min(Number(stopsEl.max), c0.stops);
      $("#s-stops").value = stopsEl.value;
      if (st.shaftIn) {
        const s = st.shaftIn;
        const k = $$("input[name=kind]", sform).find((x) => x.value === s.kind); if (k) k.checked = true;
        for (const f of ["w", "d", "stops", "floorH", "pit", "oh"]) if (s[f] != null) $("#s-" + f).value = s[f];
        if (s.w && s.d) { sform.dataset.done = "1"; runShaft(false, false); }
      }
      compute();
    },

    guide() {
      const SC = D.shaft, FC = window.FujiCabin, FS = window.FujiShaft;
      if (SC && FC && FS) {
        const r = FS.analyze(SC, { kind: "concrete", w: 1600, d: 1600, stops: 5, floorH: 3300, pit: 1200, oh: 3700, speed: 1 });
        if (r.ok) {
          const o = r.options.find((x) => x.cw === "rear" && x.door === "co2") || r.options[0];
          $("#fig-plan").insertAdjacentHTML("afterbegin", FC.shaftPlan(r, o));
          $("#fig-section").insertAdjacentHTML("afterbegin", FC.shaftSection(r));
        }
      }
      const items = [
        "Có bản vẽ kỹ thuật hố thang do Fuji ATS cung cấp, đã đối chiếu với bản vẽ kiến trúc.",
        "Giếng thang thẳng, đúng kích thước lòng thông thủy, đã trát hoàn thiện.",
        "PIT khô, đã chống thấm, đáy phẳng.",
        "OH đủ chiều cao, có móc treo ở trần giếng.",
        "Lỗ cửa tầng đúng kích thước, đã đánh dấu cốt hoàn thiện sàn từng tầng.",
        "Có nguồn điện riêng, aptomat và tiếp địa cho thang.",
        "Giếng sạch, không có vật liệu thừa, có lối vận chuyển thiết bị vào công trình."
      ];
      $("#checklist").innerHTML = items.map((t) => `<li>${icon("check")}<span>${esc(t)}</span></li>`).join("");
    },

    lookup() {
      const form = $("#lookup-form"), out = $("#lookup-result");
      const STEPS = [["signed", "Ký hợp đồng"], ["production", "Sản xuất, nhập thiết bị"], ["installing", "Lắp đặt"], ["inspection", "Kiểm định"], ["handed_over", "Bàn giao, bảo hành"]];
      const fmt = (d) => d ? fmtDate(String(d).slice(0, 10)) : "";
      protectForm(form);
      setupForm(form, async (d) => {
        if (!siteKey) {
          showResult(out, `<div class="status status--info"><p><strong>Chức năng tra cứu chưa mở trên trang này</strong></p><p>Quý khách vui lòng gọi hotline để được báo tiến độ.</p><div class="btn-row">${callBtn()}</div></div>`);
          return;
        }
        const btn = $("button[type=submit]", form);
        btn.disabled = true;
        try {
          const res = await fetch("/api/lookup", { method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: d.code, phone: d.phone, website: d.website || "", turnstile: await turnstileToken(form) }) });
          const r = await res.json().catch(() => ({}));
          if (res.status === 429) return showResult(out, limitedHtml());
          if (res.status === 422 && r.errors) return showServerErrors(form, r.errors);
          if (!res.ok || !r.status) {
            return showResult(out, `<div class="status status--info"><p><strong>Không tìm thấy công trình</strong></p><p>Mã công trình hoặc số điện thoại chưa khớp. Quý khách kiểm tra lại mã in trên hợp đồng, hoặc gọi hotline.</p><div class="btn-row">${callBtn()}</div></div>`);
          }
          const idx = STEPS.findIndex(([k]) => k === r.status);
          const steps = r.status === "cancelled"
            ? `<p>Hợp đồng đã dừng. Quý khách liên hệ Fuji ATS nếu cần thêm thông tin.</p>`
            : `<ol class="track-steps">${STEPS.map(([k, t], i) => `<li class="${i < idx ? "is-done" : i === idx ? "is-now" : ""}">${esc(t)}${i === idx ? '<span class="sr-only"> (bước hiện tại)</span>' : ""}</li>`).join("")}</ol>`;
          const maint = r.nextMaintenance
            ? `<p>Lần bảo trì tiếp theo: <strong>${esc(fmt(r.nextMaintenance))}</strong>. Kỹ thuật viên Fuji ATS gọi trước khi đến.</p>`
            : r.status === "handed_over" ? "<p>Lịch bảo trì đang được cập nhật.</p>" : "";
          showResult(out, `<div class="panel"><h2>Công trình ${esc(r.code)}</h2>${r.summary ? `<p class="muted">${esc(r.summary)}</p>` : ""}${steps}${maint}<p class="caption">Cập nhật ngày ${esc(new Date(r.updated).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }))}.</p></div>`);
        } catch {
          showResult(out, `<div class="status status--info"><p><strong>Chưa kết nối được máy chủ</strong></p><p>Quý khách thử lại sau, hoặc gọi hotline.</p><div class="btn-row">${callBtn()}</div></div>`);
        } finally {
          btn.disabled = false;
          const id = widgets.get(form);
          if (id !== undefined && window.turnstile) window.turnstile.reset(id);
        }
      });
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
        const text = `${calc.type} ${calc.cap}, ${calc.stops} điểm dừng, ${calc.origin}, ${calc.machine}; cửa ${calc.doorType || "-"}, ${calc.door}, ${calc.frame || ""}; ${calc.cw || ""}; ${calc.shaft}; vật liệu: ${calc.materials || calc.cabin}; tùy chọn: ${calc.extras}; khu vực: ${calc.region}.${calc.shaftText ? " " + calc.shaftText + "." : ""} Dự toán tham khảo: ${calc.estimate}.`;
        const box = $("#calc-summary");
        box.hidden = false;
        box.innerHTML = `<p><strong>Cấu hình từ công cụ dự toán</strong></p><p>${esc(text)}</p><p><a class="text-link" href="du-toan.html">Sửa cấu hình</a></p>`;
        form.calc.value = text.slice(0, 2900);
        if (calc.cfg) form.cfg.value = JSON.stringify(calc.cfg).slice(0, 1900);
      }
      protectForm(form);
      setupForm(form, (d) => deliver(form, "quote", d, $("#quote-result"), {
        success: (code) => `<div class="status"><p><strong>Fuji ATS đã nhận yêu cầu ${esc(code)}</strong></p>
<p>Nhân viên sẽ gọi lại theo số ${esc(d.phone)} để hẹn khảo sát. Cần tư vấn gấp, quý khách gọi hotline.</p>
<div class="btn-row">${callBtn()}</div></div>`,
        fallback: () => {
          const code = "FA" + Date.now().toString(36).toUpperCase().slice(-6);
          const body = `Mã yêu cầu: ${code}\nHọ tên: ${d.name}\nĐiện thoại: ${d.phone}\nLoại công trình: ${d.building}\nNhu cầu: ${d.service}\nSố tầng: ${d.stops || "-"}\nGhi chú: ${d.note || "-"}${d.calc ? "\nCấu hình dự toán: " + d.calc : ""}`;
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
