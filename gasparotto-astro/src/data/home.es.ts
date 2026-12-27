// Portada en español (/es/). Misma estructura que home.ts (portugués). Para cambiar textos de la portada en español se edita solo este archivo.
export const meta = {
  title: "Gasparotto Viajes | Tango, city tour y paseos en Buenos Aires",
  description:
    "Reservá shows de tango, city tour, Delta del Tigre y paseos en Buenos Aires online, con atención por WhatsApp. Agencia en Buenos Aires desde 2006.",
};

export const hero = {
  lines: ["Buenos Aires,", "a tu medida."],
  sub: "Shows de tango, city tour y paseos armados según tus fechas y tu forma de viajar.",
  secondary: { label: "Ver paseos y precios", href: "#paquetes" },
  proof: "Reservá online en pocos minutos. Agencia en Buenos Aires desde 2006.",
  alt: "Atardecer sobre el Obelisco y la Avenida 9 de Julio, en Buenos Aires",
};

export const intents = {
  title: "¿Qué querés vivir?",
  tiles: [
    { icon: "tango", title: "Quiero tango", text: "Cena show y espectáculos en teatros históricos.", cta: "Ver shows", tone: "rose", img: "/assets/tango.webp", alt: "Pareja bailando tango en un salón con cortinas de terciopelo y orquesta en vivo", pos: "74% 50%", href: "/paquetes/categoria/show-de-tango/" },
    { icon: "city", title: "Quiero conocer la ciudad", text: "Recorridos guiados por los barrios y los puntos principales.", cta: "Ver city tour", tone: "blue", img: "/assets/city-tour.webp", alt: "Puerto Madero, el Obelisco y La Boca al atardecer", pos: "62% 50%", href: "/paquetes/categoria/city-tour/" },
    { icon: "delta", title: "Descubrí nuestros paseos", text: "Delta del Tigre, bodegas y excursiones de un día.", cta: "Ver paseos", tone: "teal", img: "/assets/delta.webp", alt: "Lancha de madera navegando por el Delta del Tigre al atardecer", pos: "72% 50%", href: "/paquetes/categoria/paseos/" },
  ],
};

export const founder = {
  img: "/assets/fundador-mario.webp",
  alt: "Mario Gasparotto, fundador de Gasparotto Viajes",
  quote: "No vendemos paseos, creamos recuerdos inolvidables.",
  by: "Mario Gasparotto · Fundador de Gasparotto Viajes desde 2006",
  link: { label: "Conocé la agencia", href: "/nosotros/" },
};

export const mix = {
  title: "Viajá a tu manera",
  lead: "Reservá un paquete con todo resuelto o elegí solo lo que necesitás.",
  cards: [
    { kicker: "Paquetes", title: "Todo resuelto en una sola reserva", text: "Combinamos traslados, paseos y experiencias para que no tengas que organizar nada.", cta: "Ver paquetes", href: "/paquetes/", img: "/assets/delta.webp", alt: "Lancha navegando por el Delta del Tigre", pos: "70% 50%", tone: "bg-night" },
    { kicker: "Servicios", title: "Elegí solo lo que necesitás", text: "Cada servicio se reserva por separado: un traslado, un show, un paseo.", cta: "Ver servicios", href: "/servicios/", img: "/assets/city-tour.webp", alt: "Puerto Madero y el Obelisco al atardecer", pos: "60% 50%", tone: "bg-primary" },
  ],
};

export const featured = {
  title: "Los más elegidos",
  lead: "Elegí la fecha y reservá online en pocos minutos.",
  all: { label: "Ver todos los paseos", href: "/paquetes/" },
};

export const how = {
  title: "Cómo reservar",
  steps: [
    { n: "1", title: "Elegí", text: "Elegí la experiencia, la fecha disponible en el calendario y cuántas personas viajan." },
    { n: "2", title: "Reservá", text: "Te guardamos el lugar al instante por unos minutos, sin cobrarte nada todavía." },
    { n: "3", title: "Confirmá", text: "Pagá antes de que termine el plazo y listo. ¿Dudas o pagás desde fuera de Brasil? Escribinos por WhatsApp." },
  ],
};

export const faq = {
  title: "Preguntas frecuentes",
  items: [
    { q: "¿Cómo reservo un paseo o un show?", a: "En la página de la experiencia elegí la fecha y cuántas personas viajan y reservá online: te guardamos el lugar unos minutos, sin cobrarte nada, mientras pagás. Si preferís, también reservamos por WhatsApp." },
    { q: "¿Me buscan por el hotel?", a: "Los tours por la ciudad y por el Delta del Tigre salen desde tu hotel. En los shows de tango, el traslado depende del sector elegido." },
    { q: "¿Los precios de la web son finales?", a: "Sí. Los precios son por persona. Al reservar ves el total de tu grupo (con la opción elegida y los chicos, si viajan) antes de confirmar: es lo que pagás." },
    { q: "¿Cómo pago si no estoy en Brasil?", a: "El pago online es con Pix, en reales. Si no tenés Pix, escribinos por WhatsApp y vemos con vos cómo resolverlo." },
    { q: "¿Dónde están?", a: "Florida 537, Local 356, C1005 Ciudad Autónoma de Buenos Aires. Teléfono +54 11 6419-9083." },
  ],
};

export const finalCta = {
  title: "¿Armamos tu viaje?",
  lead: "Contanos tus fechas y cuántas personas viajan.",
  label: "Hablanos por WhatsApp",
};

export const trustLabel = "Por qué elegirnos";
export const trust = [
  { icon: "calendar", k: "Desde 2006", v: "20 años armando viajes en Buenos Aires.", badge: "" },
  { icon: "pin", k: "En pleno centro", v: "Visitanos en Calle Florida 537, Local 356.", badge: "" },
  { icon: "people", k: "Atención personal", v: "Más de 100.000 clientes ya viajaron con nosotros. Te respondemos por WhatsApp, de principio a fin.", badge: "+100.000 clientes" },
  { icon: "tag", k: "Precio final claro", v: "Ves el total antes de confirmar. Sin sorpresas.", badge: "" },
];
