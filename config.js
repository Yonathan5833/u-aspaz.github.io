/* =========================================================
   NAILS PAZ - CONFIGURACIÓN
   Todo lo que cambia con frecuencia vive en este archivo:
   servicios y precios, promociones, horarios y enlaces.
   No hace falta tocar el resto del código.
========================================================= */

window.NAILS_CONFIG = {

    /* ---------- Datos del negocio ---------- */
    business: {
        name: "Nails Paz",
        whatsapp: "527541077409",          // solo números, con código de país
        email: "contacto@unaspaz.com",
        address: "",                       // ej. "Calle X #123, Col. Centro, Chilpancingo"
        currency: "MXN",
        locale: "es-MX",
        timezone: "America/Mexico_City"
    },

    /* ---------- Enlaces de Volvify ----------
       Pega aquí los enlaces públicos de tu panel de Volvify.
       Si están vacíos, los botones de Volvify no se muestran.

       menuUrl    -> enlace de tu menú digital
       bookingUrl -> enlace de tu página de Reservas
       dataUrl    -> (opcional) una URL que devuelva JSON con
                     { categories: [], items: [], offers: [] }
                     con la misma forma que este archivo. Si existe,
                     la página mostrará esos datos en vez de los de abajo.
    */
    volvify: {
        menuUrl: "https://panel.volvify.com/m/nails-paz",
        bookingUrl: "https://panel.volvify.com/b/nails-paz",
        dataUrl: ""
    },

    /* ---------- Redes sociales ----------
       Escribe el usuario (con o sin @) o el enlace completo.
       Las que dejes vacías no se muestran.
    */
    social: {
        instagram: "",     // ej. "nailspaz"  o  "https://instagram.com/nailspaz"
        facebook: "",      // ej. "nailspaz"  o  "https://facebook.com/nailspaz"
        tiktok: "",        // ej. "nailspaz"
        x: ""              // ej. "nailspaz"
    },

    /* ---------- Pedidos por WhatsApp ----------
       Las clientas agregan servicios a "Mi pedido" y lo envían por WhatsApp.
    */
    orders: {
        enabled: true,
        title: "Mi pedido",
        sendLabel: "Enviar pedido por WhatsApp"
    },

    /* ---------- Chatbot ----------
       apiUrl vacío  -> el chatbot responde con preguntas frecuentes
                        usando los datos de este archivo (sin servidor).
       apiUrl con URL -> usa IA real (ver api/chat.js y el README).
                        Si el servidor falla, vuelve solo al modo básico.
    */
    chatbot: {
        enabled: true,
        name: "Asistente Nails Paz",
        apiUrl: "",
        welcome: "¡Hola! 🌸 Soy el asistente virtual de Nails Paz. Puedo ayudarte con servicios, precios, horarios, promociones y a agendar tu cita."
    },

    /* ---------- Menú digital ----------
       price: número (ej. 350) o null para mostrar "Consultar".
       duration: texto opcional (ej. "90 min").
       popular: true para mostrar la etiqueta "MÁS POPULAR".
       keywords: palabras que el chatbot reconoce para este servicio.
    */
    menu: {
        categories: [
            { id: "unas",    name: "Uñas" },
            { id: "cuidado", name: "Manicure y pedicure" }
        ],
        items: [
            {
                id: "acrilicas", category: "unas", name: "Uñas Acrílicas",
                description: "Extensiones resistentes y elegantes con diseños totalmente personalizados.",
                price: null, duration: null, popular: false,
                icon: "fa-regular fa-gem",
                keywords: ["acril"]
            },
            {
                id: "gel", category: "unas", name: "Gel & Gelish",
                description: "Color intenso, brillo espectacular y acabado profesional.",
                price: null, duration: null, popular: true,
                icon: "fa-solid fa-wand-magic-sparkles",
                keywords: ["gel", "gelish", "semipermanente"]
            },
            {
                id: "nailart", category: "unas", name: "Nail Art",
                description: "Diseños únicos, minimalistas, elegantes o totalmente creativos.",
                price: null, duration: null, popular: false,
                icon: "fa-regular fa-heart",
                keywords: ["nail art", "nailart", "diseno", "decorad"]
            },
            {
                id: "manicure", category: "cuidado", name: "Manicure",
                description: "Cuidado completo para mantener tus manos suaves y hermosas.",
                price: null, duration: null, popular: false,
                icon: "fa-solid fa-spa",
                keywords: ["manicure", "manicura"]
            },
            {
                id: "pedicure", category: "cuidado", name: "Pedicure",
                description: "Cuidado y belleza para tus pies, con un acabado impecable.",
                price: null, duration: null, popular: false,
                icon: "fa-solid fa-shoe-prints",
                keywords: ["pedicure", "pedicura"]
            }
        ]
    },

    /* ---------- Promociones ----------
       validFrom / validUntil: "AAAA-MM-DD" o null (sin límite).
       Las promociones fuera de fecha se ocultan solas, y si no queda
       ninguna activa, la sección completa desaparece.
       code: opcional, se muestra a la clienta y se incluye en su mensaje.
    */
    offers: [
        {
            id: "detalle-para-ti",
            label: "PROMOCIÓN ESPECIAL",
            title: "Un pequeño detalle",
            highlight: "para ti.",
            description: "Obtén un diseño especial al reservar tu próximo servicio.",
            badge: { top: "UP", big: "20%", bottom: "DESCUENTO" },
            validFrom: null,
            validUntil: null,
            code: ""
        }
    ]
};
