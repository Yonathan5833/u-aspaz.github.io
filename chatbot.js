/* =========================================================
   NAILS PAZ - CHATBOT
   - Sin servidor: responde preguntas frecuentes con los datos
     de config.js (servicios, precios, horarios, promociones).
   - Con config.chatbot.apiUrl: usa IA real (ver api/chat.js) y,
     si falla, vuelve solo al modo básico.
========================================================= */

(function (root) {

    const norm = s => String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9ñ\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const has = (text, words) => words.some(w => text.includes(w));


    function answerLocal(rawText, env) {

        const C = env.config;
        const t = norm(rawText);
        const items = env.items.filter(i => !i.hidden && !i.soldOut);
        const wa = text => env.whatsappLink(text);

        const bookAction = { label: "Agendar cita", href: C.volvify.bookingUrl || "#cita" };
        const waAction = { label: "Escribir por WhatsApp", href: wa() };

        const describePrice = i => {
            const p = env.money(i.price);
            return p ? `${p}` : "precio a consultar";
        };

        const matchedItem = items.find(i => {
            const words = [i.name, ...(i.keywords || [])].map(norm).filter(Boolean);
            return words.some(w => t.includes(w));
        });

        /* Saludo */
        if (/^(hola|buenas|buenos dias|buen dia|buenas tardes|buenas noches|hey|que tal)\b/.test(t) && t.split(" ").length <= 4) {
            return { text: "¡Hola! 🌸 ¿Te ayudo con servicios, precios, horarios, promociones o a agendar tu cita?" };
        }

        /* Gracias / despedida */
        if (has(t, ["gracias", "muchas gracias", "adios", "hasta luego", "bye"])) {
            return { text: "¡Con gusto! 💅 Aquí estaré si necesitas algo más." };
        }

        /* Pedidos */
        if (has(t, ["pedido", "pedir", "ordenar", "orden", "comprar", "encargar", "carrito"])) {
            if (!(C.orders && C.orders.enabled)) {
                return { text: "Para hacer un pedido escríbenos por WhatsApp y te atendemos enseguida 💬", actions: [waAction] };
            }
            return {
                text: "Para hacer tu pedido:\n1. En Servicios, toca \"Reservar\" en lo que quieras.\n2. También puedes abrir \"Mi pedido\" (botón de la bolsa) o escribirnos directo por WhatsApp.",
                actions: [{ label: "Ver servicios", href: "#servicios" }, waAction]
            };
        }

        /* Agendar */
        if (has(t, ["cita", "agendar", "reserv", "apartar", "turno", "disponib", "lugar"])) {
            const lines = ["Para apartar tu cita:", "1. Toca \"Agendar cita\" (te lleva a nuestra página de reservas).", "2. Elige servicio, día y hora en nuestro sistema de reservas.", "3. Recibirás la confirmación de tu reserva."];
            if (matchedItem) lines.unshift(`Perfecto, ${matchedItem.name} ✨`);
            const actions = [bookAction];
            if (C.volvify.bookingUrl) actions.push({ label: "Reservar en línea", href: C.volvify.bookingUrl });
            return { text: lines.join("\n"), actions };
        }

        /* Servicio concreto */
        if (matchedItem) {
            const lines = [`${matchedItem.name}: ${matchedItem.description}`];
            const p = env.money(matchedItem.price);
            lines.push(p ? `Precio desde ${p}.` : "El precio depende del diseño; te lo confirmamos por WhatsApp.");
            if (matchedItem.duration) lines.push(`Duración aproximada: ${matchedItem.duration}.`);
            return { text: lines.join("\n"), actions: [bookAction, waAction] };
        }

        /* Precios */
        if (has(t, ["precio", "cuesta", "cuanto", "costo", "tarifa", "cobran", "vale"])) {
            if (!items.length) {
                return { text: "Aún estamos actualizando nuestra lista de precios. Escríbenos y te cotizamos al momento.", actions: [waAction] };
            }
            const list = items.map(i => `• ${i.name}: ${describePrice(i)}`).join("\n");
            const anyAsk = items.some(i => i.price === null || i.price === undefined || i.price === "");
            return {
                text: `Estos son nuestros servicios:\n${list}` + (anyAsk ? "\n\nLos precios \"a consultar\" dependen del diseño; te cotizamos por WhatsApp." : ""),
                actions: [waAction, bookAction]
            };
        }

        /* Servicios / menú */
        if (has(t, ["servicio", "menu", "ofrecen", "hacen", "catalogo", "trabajos", "que tienen"])) {
            const list = items.map(i => `• ${i.name}`).join("\n") || "Pronto publicaremos nuestros servicios.";
            const actions = [{ label: "Ver servicios", href: "#servicios" }];
            if (C.volvify.menuUrl) actions.push({ label: "Menú completo", href: C.volvify.menuUrl });
            return { text: `Ofrecemos:\n${list}\n\n¿Quieres precios o agendar alguno?`, actions };
        }

        /* Promociones */
        if (has(t, ["promo", "oferta", "descuento", "cupon", "codigo"])) {
            if (!env.offers.length) {
                return { text: "Por ahora no tenemos promociones activas, pero publicamos novedades seguido. Escríbenos y te avisamos 🌸", actions: [waAction] };
            }
            const list = env.offers.map(o => {
                let line = `🎁 ${o.title} ${o.highlight || ""}`.trim() + `\n${o.description}`;
                if (o.validUntil) line += `\nVálida hasta el ${env.formatDate(o.validUntil)}.`;
                if (o.code) line += `\nCódigo: ${o.code}`;
                return line;
            }).join("\n\n");
            return { text: list, actions: [{ label: "Usar promoción", href: "#cita" }] };
        }

        /* Horarios: se ven al reservar */
        if (has(t, ["horario", "hora", "abren", "cierran", "abierto", "abierta", "atienden", "dias", "sabado", "domingo", "cuando"])) {
            return { text: "Trabajamos con cita previa. Los días y horas disponibles los ves en nuestra página de reservas, donde eliges el que mejor te acomode.", actions: [bookAction] };
        }

        /* Ubicación */
        if (has(t, ["donde", "ubicacion", "direccion", "llegar", "domicilio", "mapa", "estan"])) {
            if (C.business.address) {
                return { text: `Estamos en: ${C.business.address}`, actions: [waAction] };
            }
            return { text: "Con gusto te compartimos la ubicación exacta por WhatsApp cuando agendes tu cita.", actions: [waAction] };
        }

        /* Contacto y redes */
        if (has(t, ["whatsapp", "telefono", "numero", "contacto", "correo", "email", "llamar", "instagram", "facebook", "tiktok", "redes", "sigo", "seguir"])) {
            const lines = [`WhatsApp: ${env.formatPhone(C.business.whatsapp)}`, `Correo: ${C.business.email}`];
            const actions = [waAction];
            const soc = C.social || {};
            const mk = (key, name, base) => {
                const v = String(soc[key] || "").trim();
                if (!v) return;
                const url = /^https?:/i.test(v) ? v : base + v.replace(/^@/, "");
                lines.push(`${name}: ${/^https?:/i.test(v) ? url : "@" + v.replace(/^@/, "")}`);
                actions.push({ label: name, href: url });
            };
            mk("instagram", "Instagram", "https://instagram.com/");
            mk("facebook", "Facebook", "https://facebook.com/");
            mk("tiktok", "TikTok", "https://tiktok.com/@");
            return { text: lines.join("\n"), actions };
        }

        /* Pagos, materiales, duración, cuidados: no inventamos */
        if (has(t, ["pago", "pagar", "tarjeta", "efectivo", "transferencia", "anticipo", "deposito", "dura", "tiempo", "cuidado", "material", "retiro", "arreglo"])) {
            return { text: "Ese detalle lo confirma el equipo directamente según tu diseño. Escríbenos por WhatsApp y te respondemos 💬", actions: [waAction] };
        }

        /* No entendí */
        return {
            text: "No estoy segura de haber entendido 🙈. Puedo ayudarte con servicios, precios, horarios, promociones o agendar tu cita. Si prefieres, te atendemos por WhatsApp.",
            actions: [waAction]
        };
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = { answerLocal, norm };
    }

    if (typeof document === "undefined") return;


    /* =====================================================
       INTERFAZ
    ===================================================== */

    function start() {

        const C = window.NAILS_CONFIG;
        if (!C || !C.chatbot || !C.chatbot.enabled) return;

        const $ = (sel, rootEl = document) => rootEl.querySelector(sel);

        const wrapper = document.createElement("div");
        wrapper.innerHTML = `
        <button class="chat-fab" id="chatFab" aria-label="Abrir chat de ayuda" aria-expanded="false">
            <i class="fa-regular fa-comment-dots"></i>
            <span>Pregúntanos</span>
        </button>

        <section class="chat-panel" id="chatPanel" role="dialog" aria-label="Chat de ayuda">
            <header class="chat-header">
                <div class="chat-avatar">N</div>
                <div class="chat-title">
                    <strong></strong>
                    <small>Respuestas al instante</small>
                </div>
                <button class="chat-close" id="chatClose" aria-label="Cerrar chat">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </header>

            <div class="chat-messages" id="chatMessages" aria-live="polite"></div>

            <div class="chat-chips" id="chatChips"></div>

            <form class="chat-form" id="chatForm" autocomplete="off">
                <input type="text" id="chatInput" placeholder="Escribe tu pregunta..." maxlength="300" aria-label="Tu mensaje">
                <button type="submit" id="chatSend" aria-label="Enviar"><i class="fa-solid fa-paper-plane"></i></button>
            </form>
        </section>`;
        document.body.appendChild(wrapper);

        const fab = $("#chatFab");
        const panel = $("#chatPanel");
        const list = $("#chatMessages");
        const chips = $("#chatChips");
        const form = $("#chatForm");
        const input = $("#chatInput");
        const send = $("#chatSend");

        $(".chat-title strong", panel).textContent = C.chatbot.name;

        const history = [];
        let greeted = false;
        let busy = false;

        function addMessage(text, who) {
            const div = document.createElement("div");
            div.className = "chat-msg " + who;
            div.textContent = text;
            list.appendChild(div);
            list.scrollTop = list.scrollHeight;
            return div;
        }

        function addActions(actions) {
            if (!actions || !actions.length) return;
            const box = document.createElement("div");
            box.className = "chat-actions";
            actions.forEach(a => {
                const link = document.createElement("a");
                link.className = "chat-action";
                link.textContent = a.label;
                link.href = a.href;
                if (/^https?:/.test(a.href)) {
                    link.target = "_blank";
                    link.rel = "noopener";
                } else {
                    link.addEventListener("click", () => togglePanel(false));
                }
                box.appendChild(link);
            });
            list.appendChild(box);
            list.scrollTop = list.scrollHeight;
        }

        function togglePanel(open) {
            panel.classList.toggle("open", open);
            fab.setAttribute("aria-expanded", String(open));
            if (open) {
                if (!greeted) {
                    greeted = true;
                    addMessage(C.chatbot.welcome, "bot");
                }
                setTimeout(() => input.focus(), 250);
            }
        }

        fab.addEventListener("click", () => togglePanel(!panel.classList.contains("open")));
        $("#chatClose").addEventListener("click", () => togglePanel(false));
        document.addEventListener("keydown", e => {
            if (e.key === "Escape") togglePanel(false);
        });

        ["Precios", "Horarios", "Promociones", "Agendar cita"].forEach(label => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "chat-chip";
            chip.textContent = label;
            chip.addEventListener("click", () => ask(label));
            chips.appendChild(chip);
        });

        function localEnv() {
            const d = window.NailsData;
            return {
                config: C,
                items: d.items,
                offers: d.offers,
                now: d.nowInBusinessTz(),
                money: d.money,
                formatPhone: d.formatPhone,
                whatsappLink: d.whatsappLink,
                formatDate: d.formatDate,
                DAYS: [],
                DAY_ORDER: []
            };
        }

        function buildContext() {
            const d = window.NailsData;
            const now = d.nowInBusinessTz();
            return {
                negocio: C.business.name,
                moneda: C.business.currency,
                hoy: now.date,
                direccion: C.business.address || null,
                servicios: d.items.filter(i => !i.hidden && !i.soldOut).map(i => ({
                    nombre: i.name,
                    descripcion: i.description,
                    precio_desde: i.price ?? null,
                    duracion: i.duration || null
                })),
                promociones: d.offers.map(o => ({
                    titulo: `${o.title} ${o.highlight || ""}`.trim(),
                    descripcion: o.description,
                    vigente_hasta: o.validUntil || null,
                    codigo: o.code || null
                })),
                reservas_en_linea: !!C.volvify.bookingUrl
            };
        }

        async function askAI(text) {
            const res = await fetch(C.chatbot.apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: history.slice(-10),
                    context: buildContext()
                })
            });
            if (!res.ok) throw new Error("HTTP " + res.status);
            const json = await res.json();
            if (!json.reply) throw new Error("Respuesta vacía");
            return String(json.reply);
        }

        async function ask(text) {
            text = String(text || "").trim();
            if (!text || busy) return;

            busy = true;
            send.disabled = true;
            input.value = "";
            addMessage(text, "user");
            history.push({ role: "user", content: text });

            const typing = addMessage("• • •", "bot typing");
            let reply = null;
            let actions = null;

            if (C.chatbot.apiUrl) {
                try {
                    reply = await askAI(text);
                    actions = [{ label: "Agendar cita", href: "#cita" }];
                } catch (err) {
                    console.warn("IA no disponible, usando respuestas básicas:", err);
                }
            }

            if (reply === null) {
                const local = answerLocal(text, localEnv());
                reply = local.text;
                actions = local.actions;
                await new Promise(r => setTimeout(r, 350));
            }

            typing.remove();
            addMessage(reply, "bot");
            addActions(actions);
            history.push({ role: "assistant", content: reply });

            busy = false;
            send.disabled = false;
            input.focus();
        }

        form.addEventListener("submit", e => {
            e.preventDefault();
            ask(input.value);
        });
    }

    document.addEventListener("nails:ready", start);

})(typeof window !== "undefined" ? window : globalThis);
