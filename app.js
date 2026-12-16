/* =========================================================
   NAILS PAZ - MENÚ DIGITAL, PROMOCIONES Y RESERVAS
   Lee todo de config.js (o de volvify.dataUrl si existe).
========================================================= */

(function () {

    const C = window.NAILS_CONFIG;
    if (!C) { console.error("Falta config.js"); return; }

    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

    const money = n => (n === null || n === undefined || n === "")
        ? null
        : new Intl.NumberFormat(C.business.locale, {
            style: "currency",
            currency: C.business.currency,
            maximumFractionDigits: 0
        }).format(Number(n));

    /* Datos vivos (se pueden reemplazar desde Volvify) */
    const data = {
        categories: C.menu.categories.slice(),
        items: C.menu.items.slice(),
        offers: C.offers.slice()
    };

    /* ---------- Fecha y hora en la zona del negocio ---------- */

    function nowInBusinessTz() {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: C.business.timezone,
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hour12: false
        }).formatToParts(new Date());
        const get = type => parts.find(p => p.type === type).value;
        const hour = get("hour") === "24" ? "00" : get("hour");
        return {
            date: `${get("year")}-${get("month")}-${get("day")}`,
            minutes: Number(hour) * 60 + Number(get("minute"))
        };
    }

    const formatDate = isoDate => {
        const [y, m, d] = isoDate.split("-").map(Number);
        return new Intl.DateTimeFormat(C.business.locale, {
            timeZone: "UTC", day: "numeric", month: "long", year: "numeric"
        }).format(new Date(Date.UTC(y, m - 1, d)));
    };

    function formatPhone(digits) {
        const d = String(digits).replace(/\D/g, "");
        if (d.startsWith("52") && d.length === 12) {
            return `+52 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
        }
        return "+" + d;
    }

    function whatsappLink(text) {
        const base = `https://wa.me/${C.business.whatsapp}`;
        return text ? `${base}?text=${encodeURIComponent(text)}` : base;
    }


    /* ---------- Opcionalmente: datos desde Volvify ---------- */

    async function loadRemoteData() {
        const url = C.volvify.dataUrl;
        if (!url) return;
        try {
            const res = await fetch(url, { cache: "no-store" });
            if (!res.ok) throw new Error("HTTP " + res.status);
            const json = await res.json();
            if (Array.isArray(json.categories)) data.categories = json.categories;
            if (Array.isArray(json.items)) data.items = json.items;
            if (Array.isArray(json.offers)) data.offers = json.offers;
        } catch (err) {
            console.warn("No se pudieron cargar los datos remotos, se usa config.js:", err);
        }
    }

    function activeOffers() {
        const today = nowInBusinessTz().date;
        return data.offers.filter(o =>
            (!o.validFrom || o.validFrom <= today) &&
            (!o.validUntil || o.validUntil >= today)
        );
    }


    /* =====================================================
       MENÚ DIGITAL
    ===================================================== */

    let activeCategory = "all";

    function renderMenu() {
        const tabs = $("#menuTabs");
        const grid = $("#menuGrid");
        if (!grid) return;

        const usedCategories = data.categories.filter(c =>
            data.items.some(i => i.category === c.id)
        );

        if (tabs) {
            if (usedCategories.length > 1) {
                tabs.innerHTML =
                    `<button class="menu-tab ${activeCategory === "all" ? "active" : ""}" data-cat="all">Todos</button>` +
                    usedCategories.map(c =>
                        `<button class="menu-tab ${activeCategory === c.id ? "active" : ""}" data-cat="${esc(c.id)}">${esc(c.name)}</button>`
                    ).join("");
            } else {
                tabs.innerHTML = "";
            }
        }

        const items = data.items.filter(i =>
            !i.hidden && !i.soldOut &&
            (activeCategory === "all" || i.category === activeCategory)
        );

        if (!items.length) {
            grid.innerHTML = `<div class="menu-empty">Pronto publicaremos nuestros servicios. Mientras tanto, escríbenos por WhatsApp.</div>`;
            return;
        }

        grid.innerHTML = items.map((item, index) => {
            const price = money(item.price);
            const priceHtml = price
                ? `<strong class="service-price"><small>Desde</small>${esc(price)}</strong>`
                : `<strong class="service-price ask">Precio a consultar</strong>`;

            return `
            <article class="service-card ${item.popular ? "featured" : ""}">
                ${item.popular ? `<div class="popular">MÁS POPULAR</div>` : ""}
                <div class="service-icon"><i class="${esc(item.icon || "fa-solid fa-spa")}"></i></div>
                <span>${String(index + 1).padStart(2, "0")}</span>
                <h3>${esc(item.name)}</h3>
                <p>${esc(item.description)}</p>
                ${item.duration ? `<span class="service-meta"><i class="fa-regular fa-clock"></i> ${esc(item.duration)}</span>` : ""}
                <div class="service-footer">
                    ${priceHtml}
                </div>
                <a href="#cita" class="service-reserve">
                    Reservar <i class="fa-solid fa-arrow-right"></i>
                </a>
            </article>`;
        }).join("");
    }

    function setupMenuEvents() {
        const tabs = $("#menuTabs");
        if (tabs) {
            tabs.addEventListener("click", e => {
                const btn = e.target.closest(".menu-tab");
                if (!btn) return;
                activeCategory = btn.dataset.cat;
                renderMenu();
            });
        }

    }

    function renderVolvifyLinks() {
        const box = $("#volvifyLinks");
        if (!box) return;
        const links = [];

        if (C.volvify.menuUrl) {
            links.push(`<a class="button button-outline" href="${esc(C.volvify.menuUrl)}" target="_blank" rel="noopener">
                <i class="fa-solid fa-book-open"></i> Ver menú completo</a>`);
        }
        if (C.volvify.bookingUrl) {
            links.push(`<a class="button button-primary" href="${esc(C.volvify.bookingUrl)}" target="_blank" rel="noopener">
                <i class="fa-regular fa-calendar-check"></i> Reservar en línea</a>`);
        }
        box.innerHTML = links.join("");
    }


    /* =====================================================
       PROMOCIONES
    ===================================================== */

    function renderOffers() {
        const section = $("#promociones");
        const mount = $("#offersMount");
        if (!section || !mount) return;

        const offers = activeOffers();

        $$('a[href="#promociones"]').forEach(a => {
            a.style.display = offers.length ? "" : "none";
        });
        section.style.display = offers.length ? "" : "none";

        mount.innerHTML = offers.map(o => `
            <div class="promo-box">
                <div class="promo-content">
                    <span class="eyebrow">${esc(o.label || "PROMOCIÓN")}</span>
                    <h2>${esc(o.title)} <span>${esc(o.highlight || "")}</span></h2>
                    <p>${esc(o.description)}</p>
                    ${o.validUntil ? `<span class="promo-until">Válida hasta el ${esc(formatDate(o.validUntil))}</span>` : ""}
                    ${o.code ? `<div class="promo-code">CÓDIGO: ${esc(o.code)}</div><br>` : ""}
                    <a href="#cita" class="button button-light" data-offer="${esc(o.id)}">
                        Aprovechar promoción <i class="fa-solid fa-arrow-right"></i>
                    </a>
                </div>
                ${o.badge ? `
                <div class="promo-number">
                    <span>${esc(o.badge.top || "")}</span>
                    <strong>${esc(o.badge.big || "")}</strong>
                    <small>${esc(o.badge.bottom || "")}</small>
                </div>` : ""}
            </div>`).join("");
    }

    /* =====================================================
       BOTONES DE RESERVA -> página de reservas de Volvify
       Cualquier enlace a "#cita" (menú, hero, tarjetas, promociones,
       chatbot...) abre la página de reservas.
    ===================================================== */

    function bookingTarget() {
        return C.volvify.bookingUrl ||
            whatsappLink("Hola, quiero agendar una cita 🌸");
    }

    function setupBookingLinks() {
        const url = bookingTarget();

        $$('a[href="#cita"]').forEach(a => {
            a.href = url;
            a.target = "_blank";
            a.rel = "noopener";
        });

        /* Para botones creados después (tarjetas del menú, promociones, chatbot) */
        document.addEventListener("click", e => {
            const link = e.target.closest('a[href="#cita"]');
            if (!link) return;
            e.preventDefault();
            window.open(bookingTarget(), "_blank", "noopener");
        });
    }


    /* =====================================================
       DATOS DE CONTACTO
    ===================================================== */

    function socialUrl(kind, value) {
        const v = String(value || "").trim();
        if (!v) return null;
        if (/^https?:\/\//i.test(v)) return v;
        const user = v.replace(/^@/, "");
        const base = {
            instagram: "https://instagram.com/",
            facebook: "https://facebook.com/",
            tiktok: "https://tiktok.com/@",
            x: "https://x.com/"
        }[kind];
        return base + encodeURIComponent(user);
    }

    function socialLabel(value) {
        const v = String(value || "").trim();
        if (/^https?:\/\//i.test(v)) {
            try { return "@" + new URL(v).pathname.split("/").filter(Boolean).pop().replace(/^@/, ""); }
            catch (e) { return v; }
        }
        return "@" + v.replace(/^@/, "");
    }

    const SOCIALS = [
        { key: "instagram", name: "Instagram", icon: "fa-brands fa-instagram" },
        { key: "facebook", name: "Facebook", icon: "fa-brands fa-facebook-f" },
        { key: "tiktok", name: "TikTok", icon: "fa-brands fa-tiktok" },
        { key: "x", name: "X", icon: "fa-brands fa-x-twitter" }
    ];

    function renderContact() {
        const phone = formatPhone(C.business.whatsapp);

        $$("[data-bind='whatsapp-phone']").forEach(el => el.textContent = phone);
        $$("[data-bind='email']").forEach(el => el.textContent = C.business.email);

        const cards = [];
        const card = (href, icon, label, value, cls) => `
            <a href="${esc(href)}" ${/^https?:/.test(href) ? 'target="_blank" rel="noopener"' : ""} class="contact-card ${cls}">
                <i class="${icon}"></i>
                <div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>
                <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </a>`;

        cards.push(card(whatsappLink(), "fa-brands fa-whatsapp", "WhatsApp", phone, "whatsapp"));

        SOCIALS.forEach(s => {
            const url = socialUrl(s.key, (C.social || {})[s.key]);
            if (url) cards.push(card(url, s.icon, s.name, socialLabel(C.social[s.key]), s.key));
        });

        cards.push(card("mailto:" + C.business.email, "fa-regular fa-envelope", "Correo", C.business.email, "email"));

        const grid = $("#contactGrid");
        if (grid) grid.innerHTML = cards.join("");

        const foot = $("#footerSocial");
        if (foot) {
            const links = SOCIALS.map(s => {
                const url = socialUrl(s.key, (C.social || {})[s.key]);
                return url ? `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${s.name}"><i class="${s.icon}"></i></a>` : "";
            }).join("");
            foot.innerHTML = links +
                `<a href="${esc(whatsappLink())}" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>`;
        }
    }


    /* =====================================================
       INICIO
    ===================================================== */

    async function init() {
        await loadRemoteData();

        renderMenu();
        setupMenuEvents();
        renderVolvifyLinks();

        renderOffers();

        setupBookingLinks();
        renderContact();

        /* Se expone para que el chatbot use los mismos datos */
        window.NailsData = {
            get items() { return data.items; },
            get offers() { return activeOffers(); },
            nowInBusinessTz, formatPhone, whatsappLink, formatDate, money, esc
        };
        document.dispatchEvent(new CustomEvent("nails:ready"));
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
