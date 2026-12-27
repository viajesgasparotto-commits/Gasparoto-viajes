// Home in English (/en/). Same structure as home.ts (Portuguese). To change the English home texts, edit only this file.
export const meta = {
  title: "Gasparotto Viajes | Tango shows and tours in Buenos Aires",
  description:
    "Book tango shows, city tours, the Tigre Delta and day trips in Buenos Aires online, with support on WhatsApp. A Buenos Aires travel agency since 2006.",
};

export const hero = {
  lines: ["Buenos Aires,", "your way."],
  sub: "Tango shows, city tours and day trips planned around your dates and the way you like to travel.",
  secondary: { label: "See tours and prices", href: "#paquetes" },
  proof: "Book online in a few minutes. A Buenos Aires travel agency since 2006.",
  alt: "Sunset over the Obelisk and 9 de Julio Avenue in Buenos Aires",
};

export const intents = {
  title: "What do you want to experience?",
  tiles: [
    { icon: "tango", title: "I want tango", text: "Dinner shows and performances in historic venues.", cta: "See shows", tone: "rose", img: "/assets/tango.webp", alt: "Couple dancing tango in a hall with velvet curtains and a live orchestra", pos: "74% 50%", href: "/paquetes/categoria/show-de-tango/" },
    { icon: "city", title: "I want to see the city", text: "Guided tours through the neighborhoods and main sights.", cta: "See city tours", tone: "blue", img: "/assets/city-tour.webp", alt: "Puerto Madero, the Obelisk and La Boca at sunset", pos: "62% 50%", href: "/paquetes/categoria/city-tour/" },
    { icon: "delta", title: "Discover our tours", text: "The Tigre Delta, wineries and day trips.", cta: "See tours", tone: "teal", img: "/assets/delta.webp", alt: "Wooden boat sailing through the Tigre Delta at sunset", pos: "72% 50%", href: "/paquetes/categoria/paseos/" },
  ],
};

export const founder = {
  img: "/assets/fundador-mario.webp",
  alt: "Mario Gasparotto, founder of Gasparotto Viajes",
  quote: "We don't sell tours, we create unforgettable memories.",
  by: "Mario Gasparotto · Founder of Gasparotto Viajes since 2006",
  link: { label: "Meet the agency", href: "/nosotros/" },
};

export const mix = {
  title: "Travel your way",
  lead: "Book a package with everything sorted, or choose only what you need.",
  cards: [
    { kicker: "Packages", title: "Everything sorted in one booking", text: "We combine transfers, tours and experiences so you don't have to organize anything.", cta: "See packages", href: "/paquetes/", img: "/assets/delta.webp", alt: "Boat sailing through the Tigre Delta", pos: "70% 50%", tone: "bg-night" },
    { kicker: "Services", title: "Choose only what you need", text: "Each service is booked separately: a transfer, a show, a tour.", cta: "See services", href: "/servicios/", img: "/assets/city-tour.webp", alt: "Puerto Madero and the Obelisk at sunset", pos: "60% 50%", tone: "bg-primary" },
  ],
};

export const featured = {
  title: "Most popular",
  lead: "Choose the date and book online in a few minutes.",
  all: { label: "See all tours", href: "/paquetes/" },
};

export const how = {
  title: "How to book",
  steps: [
    { n: "1", title: "Choose", text: "Choose the experience, an available date on the calendar and how many people are traveling." },
    { n: "2", title: "Book", text: "We hold your spot instantly for a few minutes, without charging anything yet." },
    { n: "3", title: "Confirm", text: "Pay before the time runs out and you're done. Questions, or paying from outside Brazil? Message us on WhatsApp." },
  ],
};

export const faq = {
  title: "Frequently asked questions",
  items: [
    { q: "How do I book a tour or a show?", a: "On the experience page, choose the date and how many people are traveling and book online: we hold your spot for a few minutes, free of charge, while you pay. If you prefer, we can also book on WhatsApp." },
    { q: "Do you pick us up at the hotel?", a: "City tours and Tigre Delta tours leave from your hotel. For tango shows, transfers depend on the seating category you choose." },
    { q: "Are the prices on the website final?", a: "Yes. Prices are per person. When booking you see your group's total (with the chosen option and children, if any) before confirming: that's what you pay." },
    { q: "How do I pay if I'm not in Brazil?", a: "Online payment is by Pix, in Brazilian reais. If you don't have Pix, message us on WhatsApp and we'll find a way that works for you." },
    { q: "Where are you located?", a: "Florida 537, Local 356, C1005 Autonomous City of Buenos Aires. Phone +54 11 6419-9083." },
  ],
};

export const finalCta = {
  title: "Shall we plan your trip?",
  lead: "Tell us your dates and how many people are traveling.",
  label: "Message us on WhatsApp",
};

export const trustLabel = "Why choose us";
export const trust = [
  { icon: "calendar", k: "Since 2006", v: "20 years planning trips in Buenos Aires.", badge: "" },
  { icon: "pin", k: "Right downtown", v: "Visit us at Calle Florida 537, Local 356.", badge: "" },
  { icon: "people", k: "Personal service", v: "Over 100,000 clients have traveled with us. We answer you on WhatsApp, from start to finish.", badge: "+100,000 clients" },
  { icon: "tag", k: "Clear final price", v: "You see the total before confirming. No surprises.", badge: "" },
];
