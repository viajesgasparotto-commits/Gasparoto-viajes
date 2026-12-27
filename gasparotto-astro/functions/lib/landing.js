// Páginas de categoría que venden (shows de tango, city tour, passeios, Uruguai): título, textos, tabla de precios y preguntas.
// Son las que Google muestra para búsquedas con intención de compra ("show de tango em Buenos Aires"). Los precios, la cantidad de opciones y los
// enlaces salen de lo publicado en el panel; acá solo van los textos. Un dato de una casa o paseo aparece solo si ese producto está publicado.
// Una categoría que no está acá sigue saliendo con la página genérica (functions/_middleware.js).
import { esc, labels, unitLabel } from "./html.js";
import { flatUpTo, optionsOf, priceCents } from "./ficha.js";
import { BRAND, absUrl, siteUrl, breadcrumbLd, priceCurrency } from "./seo.js";
import { langPathOf, pick } from "./i18n.js";
import { eventDay } from "./vitrine.js";

const langKey = (lang) => pick(lang, "pt", "es", "en");

const T = {
  pt: { price: (n) => `Preços: ${n}`, p: "Opção", inc: "O que inclui", val: "Por pessoa", from: "a partir de ", ask: "Consultar", choose: "Como escolher", faq: "Perguntas frequentes", read: "Leia antes de reservar", note: "Preços por pessoa, em reais. A disponibilidade de cada dia aparece no calendário de cada página.", home: "Início", all: "Passeios" },
  es: { price: (n) => `Precios: ${n}`, p: "Opción", inc: "Qué incluye", val: "Por persona", from: "desde ", ask: "Consultar", choose: "Cómo elegir", faq: "Preguntas frecuentes", read: "", note: "Precios por persona. La disponibilidad de cada día figura en el calendario de cada página.", home: "Inicio", all: "Paseos" },
  en: { price: (n) => `Prices: ${n}`, p: "Option", inc: "What's included", val: "Per person", from: "from ", ask: "Ask us", choose: "How to choose", faq: "Frequently asked questions", read: "", note: "Prices per person. Each page has a calendar with the available dates.", home: "Home", all: "Tours" },
};

// Aviso bajo la tabla de los productos cargados en pesos.
const AR = {
  pt: "Valores em pesos argentinos (AR$). Fale com a gente pelo WhatsApp para saber o valor em reais e confirmar a data.",
  es: "Valores en pesos argentinos. Escribinos por WhatsApp para confirmar la fecha.",
  en: "Prices in Argentine pesos (AR$). Message us on WhatsApp to confirm your date.",
};
// Opcionales: val = título de la columna de precio, note = aviso bajo la tabla.
// h1, title, desc, lead · kind = nombre corto para la tabla · pick = [slug en portugués, texto] · faq = [pregunta, respuesta] · posts = notas del blog (solo portugués)
const PAGES = {
  "show-de-tango": {
    pt: (d) => ({
      h1: "Shows de tango em Buenos Aires", kind: "shows de tango em Buenos Aires",
      title: "Show de tango em Buenos Aires: preços e reserva",
      desc: `Compare ${d.n} shows de tango em Buenos Aires a partir de ${d.min}: só o espetáculo ou com jantar, bebidas e traslado. Reserve online e pague com Pix.`,
      lead: `${d.n} opções nas casas mais conhecidas da cidade, a partir de ${d.min} por pessoa: só o espetáculo ou a noite completa, com jantar, bebidas e traslado.`,
      pick: [
        ["tango-porteno", "Tango Porteño: fica na Cerrito 570, pertinho do Obelisco. Boa escolha para quem se hospeda no Centro. Tem opção com jantar, bebidas à vontade e traslado, ou somente show."],
        ["madero-tango-show-de-tango-em-buenos-aires", "Madero Tango: em Puerto Madero, é a casa com mais categorias, de somente show até a Black, com mesa privativa e champagne."],
        ["astor-piazzola", "Palacio Tango (Tango Güemes): na Galeria Güemes, Florida 165. Na opção Plateia, além do jantar, há uma aula de tango gratuita antes do show."],
        ["catulo", "Catulo Tango: no Abasto, o bairro de Carlos Gardel. No Cena Show cada reserva tem mesa individual, sem dividir com desconhecidos."],
        ["show-de-tango-michelangelo", "Michelangelo: na Balcarce 433, em San Telmo. Mistura tango e folclore no mesmo espetáculo, com jantar de 3 etapas."],
        ["sr-tango-ejecutivo", "Señor Tango: em Barracas, uma grande produção, com jantar executivo, bebidas à vontade e traslado."],
        ["cafe-de-los-angelitos", "Café de los Angelitos: na Av. Rivadavia 2100, um café histórico, com jantar de 3 etapas, bebidas à vontade e traslado."],
      ],
      faq: [
        ["Quanto custa um show de tango em Buenos Aires?", `Aqui os preços vão de ${d.min} a ${d.max} por pessoa. O que mais pesa é o que está incluído: somente o espetáculo é o mais barato; com jantar, bebidas e traslado custa mais, e as categorias com mesa privativa são as mais caras.`],
        ["Dá para assistir ao show sem jantar?", "Sim. Várias casas vendem a opção somente show, sem jantar nem traslado. Na tabela acima você vê quais têm essa opção e o preço de cada uma."],
        ["O traslado do hotel está incluído?", "Na maioria das opções com jantar, sim, para hotéis da região central; em algumas casas, Palermo tem custo adicional. Nas opções somente show você vai por conta própria. Confira a lista do que inclui antes de reservar."],
        ["A que horas começa?", "Em geral, o jantar começa entre 19h e 21h e o espetáculo entre 21h e 22h, conforme a casa. Os horários estão na página de cada show."],
        ["Como faço para reservar e pagar?", "Escolha a data na página do show, informe seus dados e pague online: Pix em reais ou Mercado Pago em pesos. O atendimento é em português, pelo WhatsApp."],
      ],
      posts: ["melhor-show-de-tango-em-buenos-aires", "show-de-tango-com-ou-sem-jantar", "palacio-tango-madero-tango-ou-tango-porteno", "como-se-vestir-para-um-show-de-tango", "show-de-tango-com-criancas", "senor-tango-vale-a-pena"],
    }),
    es: (d) => ({
      h1: "Shows de tango en Buenos Aires", kind: "shows de tango en Buenos Aires",
      title: "Show de tango en Buenos Aires: precios y reservas",
      desc: `Compará ${d.n} shows de tango en Buenos Aires: solo el espectáculo o cena show con bebidas y traslado. Precios por persona y reserva online.`,
      lead: `${d.n} opciones en las casas de tango más conocidas: solo el espectáculo o la noche completa, con cena, bebidas y traslado.`,
      pick: [
        ["tango-porteno", "Tango Porteño: en Cerrito 570, al lado del Obelisco. Tiene opción con cena, bebidas libres y traslado, o solo show."],
        ["madero-tango-show-de-tango-em-buenos-aires", "Madero Tango: en Puerto Madero, la casa con más categorías, desde solo show hasta la Black, con mesa privada y champagne."],
        ["astor-piazzola", "Palacio Tango (Tango Güemes): en la Galería Güemes, Florida 165. La opción Platea suma una clase de tango gratuita antes del show."],
        ["catulo", "Catulo Tango: en el Abasto, el barrio de Carlos Gardel. En la Cena Show cada reserva tiene mesa individual."],
        ["show-de-tango-michelangelo", "Michelangelo: en Balcarce 433, San Telmo. Combina tango y folclore en el mismo espectáculo."],
        ["sr-tango-ejecutivo", "Señor Tango: en Barracas, una gran producción con cena ejecutiva, bebidas libres y traslado."],
        ["cafe-de-los-angelitos", "Café de los Angelitos: en Av. Rivadavia 2100, un café histórico, con cena de 3 pasos, bebidas libres y traslado."],
      ],
      faq: [
        ["¿Cuánto cuesta un show de tango en Buenos Aires?", `En esta página los precios van de ${d.min} a ${d.max} por persona. Solo el espectáculo es lo más económico; con cena, bebidas y traslado cuesta más, y las categorías con mesa privada son las más caras.`],
        ["¿Se puede ver el show sin cenar?", "Sí. Varias casas venden la opción solo show, sin cena ni traslado."],
        ["¿El traslado está incluido?", "En la mayoría de las opciones con cena sí, para hoteles de la zona céntrica; en algunas casas Palermo tiene un costo adicional. En las opciones de solo show se va por cuenta propia."],
        ["¿A qué hora empieza?", "En general la cena empieza entre las 19 y las 21 y el espectáculo entre las 21 y las 22, según la casa."],
        ["¿Cómo reservo?", "Elegí la fecha en la página del show, completá tus datos y pagá online. Si tenés dudas, te respondemos por WhatsApp."],
      ],
    }),
    en: (d) => ({
      h1: "Tango shows in Buenos Aires", kind: "tango shows in Buenos Aires",
      title: "Tango shows in Buenos Aires: prices and tickets",
      desc: `Compare ${d.n} tango shows in Buenos Aires: show only, or dinner show with drinks and hotel transfer. Prices per person and online booking.`,
      lead: `${d.n} options at the city's best-known tango houses: the show on its own, or a full evening with dinner, drinks and transfer.`,
      pick: [
        ["tango-porteno", "Tango Porteño: at Cerrito 570, next to the Obelisk. Dinner with unlimited drinks and transfer, or show only."],
        ["madero-tango-show-de-tango-em-buenos-aires", "Madero Tango: in Puerto Madero, with the widest range of categories, from show only to Black, with a private table and champagne."],
        ["astor-piazzola", "Palacio Tango (Tango Güemes): in Galería Güemes, Florida 165. The Platea option adds a free tango lesson before the show."],
        ["catulo", "Catulo Tango: in Abasto, Carlos Gardel's neighborhood. With the dinner show, each booking gets its own table."],
        ["show-de-tango-michelangelo", "Michelangelo: at Balcarce 433, San Telmo. Tango and Argentine folk music in the same show."],
        ["sr-tango-ejecutivo", "Señor Tango: in Barracas, a large-scale production with dinner, unlimited drinks and transfer."],
        ["cafe-de-los-angelitos", "Café de los Angelitos: at Av. Rivadavia 2100, a historic café, with a 3-course dinner, unlimited drinks and transfer."],
      ],
      faq: [
        ["How much does a tango show in Buenos Aires cost?", `On this page prices range from ${d.min} to ${d.max} per person. The show on its own is the cheapest; dinner, drinks and transfer cost more, and private-table categories are the most expensive.`],
        ["Can I see the show without dinner?", "Yes. Several houses sell a show-only option, without dinner or transfer."],
        ["Is hotel transfer included?", "In most dinner options, yes, for hotels in the central area; some houses charge extra for Palermo. With show only, you make your own way there."],
        ["What time does it start?", "Dinner usually starts between 7 and 9 pm and the show between 9 and 10 pm, depending on the house."],
      ],
    }),
  },
  "city-tour": {
    pt: (d) => ({
      h1: "City tour em Buenos Aires em português", kind: "city tour em Buenos Aires",
      title: "City tour em Buenos Aires em português: preços",
      desc: `City tour em Buenos Aires com guia em português a partir de ${d.min}: Recoleta, Plaza de Mayo, Caminito e Puerto Madero. Reserve online e pague com Pix.`,
      lead: `Conheça os principais bairros em meio dia, com guia em português e transporte, a partir de ${d.min} por pessoa.`,
      pick: [
        ["city-tour-clasico", "City Tour Clássico: o mais procurado para a primeira vez na cidade. São 4h30, mais de 40 pontos turísticos e 7 paradas com desembarque, em grupo, com busca no hotel. De segunda a sábado inclui degustação de vinhos."],
        ["city-fotografico-privado", "City Fotográfico Privado: 4 horas em veículo só para o seu grupo, com roteiro flexível e uma profissional que dirige, guia e fotografa. As fotos editadas já estão incluídas."],
      ],
      faq: [
        ["Quanto custa um city tour em Buenos Aires?", `Aqui, a partir de ${d.min} por pessoa. O tour em grupo é o mais econômico; o privativo custa mais porque o veículo e o roteiro são só do seu grupo.`],
        ["Quais lugares o city tour visita?", "Palermo, Recoleta, o Obelisco, a Plaza de Mayo e a Casa Rosada, San Telmo, La Boca, com o Caminito, e Puerto Madero."],
        ["Quanto tempo dura e quais são os horários?", "O City Tour Clássico dura cerca de 4 horas e 30 minutos, com saídas às 9h e às 14h. O City Fotográfico dura 4 horas, das 9h às 13h ou das 13h30 às 17h30."],
        ["Tem guia em português?", "Sim, os dois passeios têm atendimento em português."],
        ["A entrada no Cemitério da Recoleta está incluída?", "Não. A visita passa pela Igreja do Pilar e pela área externa; o ingresso ao cemitério é pago à parte, por quem quiser entrar em outro momento."],
      ],
      posts: ["city-tour-em-buenos-aires-vale-a-pena", "onibus-turistico-ou-city-tour-buenos-aires", "roteiro-3-dias-em-buenos-aires", "o-que-fazer-em-buenos-aires", "caminito-la-boca-o-que-fazer-e-seguro", "ensaio-fotografico-em-buenos-aires"],
    }),
    es: () => ({
      h1: "City tour en Buenos Aires", kind: "city tour en Buenos Aires",
      title: "City tour en Buenos Aires: precios y recorrido",
      desc: "City tour en Buenos Aires con guía y traslado: Recoleta, Plaza de Mayo, San Telmo, Caminito y Puerto Madero. En grupo o privado con fotos. Reservá online.",
      lead: "Los barrios principales en medio día, con guía y transporte: en grupo o en privado, con fotógrafa incluida.",
      pick: [
        ["city-tour-clasico", "City Tour Clásico: el más elegido para la primera vez. Son 4 h 30, más de 40 puntos turísticos y 7 paradas con descenso, en grupo y con búsqueda en el hotel. De lunes a sábado incluye degustación de vinos."],
        ["city-fotografico-privado", "City Fotográfico Privado: 4 horas en un vehículo solo para tu grupo, con recorrido flexible y una profesional que maneja, guía y saca las fotos, ya incluidas y editadas."],
      ],
      faq: [
        ["¿Cuánto cuesta un city tour en Buenos Aires?", "El tour en grupo es el más económico; el privado cuesta más porque el vehículo y el recorrido son solo para tu grupo. En la tabla de arriba está el precio de cada uno."],
        ["¿Qué lugares recorre?", "Palermo, Recoleta, el Obelisco, Plaza de Mayo y Casa Rosada, San Telmo, La Boca con Caminito, y Puerto Madero."],
        ["¿Cuánto dura y a qué hora sale?", "El City Tour Clásico dura unas 4 horas y media, con salidas a las 9 y a las 14. El Fotográfico dura 4 horas, de 9 a 13 o de 13:30 a 17:30."],
        ["¿En qué idioma es?", "El City Tour Clásico se hace en español, portugués o inglés; el Fotográfico, en español o portugués."],
      ],
    }),
    en: () => ({
      h1: "City tours in Buenos Aires", kind: "Buenos Aires city tours",
      title: "Buenos Aires city tours: prices and itinerary",
      desc: "Guided Buenos Aires city tours with transport: Recoleta, Plaza de Mayo, San Telmo, Caminito and Puerto Madero. Small group or private photo tour.",
      lead: "The main neighborhoods in half a day, with a guide and transport: in a group, or private with a photographer included.",
      pick: [
        ["city-tour-clasico", "Classic City Tour: the usual choice for a first visit. 4.5 hours, more than 40 sights and 7 stops, in a group, with hotel pickup. Wine tasting included Monday to Saturday."],
        ["city-fotografico-privado", "Private Photo City Tour: 4 hours in a vehicle just for your group, with a flexible route and a professional who drives, guides and takes the photos, edited and included."],
      ],
      faq: [
        ["What does the city tour visit?", "Palermo, Recoleta, the Obelisk, Plaza de Mayo and Casa Rosada, San Telmo, La Boca with Caminito, and Puerto Madero."],
        ["How long is it and when does it leave?", "The Classic City Tour takes about 4.5 hours and leaves at 9 am and 2 pm. The photo tour takes 4 hours, from 9 am to 1 pm or 1:30 to 5:30 pm."],
        ["Is it in English?", "The Classic City Tour is available in English, Spanish or Portuguese. The photo tour is in Spanish or Portuguese."],
      ],
    }),
  },
  paseos: {
    pt: (d) => ({
      h1: "Passeios em Buenos Aires e arredores", kind: "passeios em Buenos Aires e arredores",
      title: "Passeios em Buenos Aires: Tigre, Temaikèn e mais",
      desc: `Passeios saindo de Buenos Aires a partir de ${d.min}: Tigre e Delta, Temaikèn, Campanópolis e dia de campo. Reserve online, com atendimento em português.`,
      lead: "Delta do Tigre, vila medieval, bioparque e dia de campo: passeios saindo de Buenos Aires, com transporte e reserva online.",
      pick: [
        ["passeio-tigre-delta-navegacao", "Tigre e Delta do Paraná: meio dia, com 1 hora de navegação, Puerto de Frutos e busca no hotel. O mais fácil de encaixar em uma viagem curta."],
        ["temaiken-excursao-com-transporte-e-ingresso", "Temaikèn: bioparque em Escobar, com aquário e áreas naturais. Bom para ir com crianças. Transporte e ingresso incluídos, de quarta a sábado."],
        ["campanopolis-excursao-vila-medieval", "Campanópolis: uma vila de estilo medieval feita com materiais recuperados, ótima para fotos. Saída do Teatro Colón, de quarta a sábado."],
        ["estancia-don-silvano-fiesta-gaucha-buenos-aires", "Estância Don Silvano: dia de campo com churrasco, passeio a cavalo e danças folclóricas, com transporte privativo para 2 a 4 pessoas."],
        ["pacote-classico", "Pacote Clássico: City Tour de dia e jantar show no Catulo Tango à noite, em uma única reserva."],
        ["transfer-privativo-em-buenos-aires-aeroparque-jorge-newbery-aep", "Transfer do Aeroparque: veículo exclusivo e motorista brasileiro, com monitoramento do voo."],
      ],
      faq: [
        ["Qual passeio escolher com pouco tempo?", "O de Tigre e Delta leva cerca de 4 horas, pela manhã, e deixa a tarde livre. Temaikèn e o dia de campo ocupam boa parte do dia."],
        ["Os passeios incluem transporte?", "Sim. Tigre e o dia de campo incluem busca no hotel; Campanópolis sai do Teatro Colón. Os detalhes estão na página de cada passeio."],
        ["Quais são bons para ir com crianças?", "Temaikèn é o mais indicado, com animais, aquário e espaço para caminhar. Na Estância Don Silvano, crianças de 0 a 3 anos não pagam ingresso."],
        ["Como reservo e pago?", "Escolha a data na página do passeio e pague online: Pix em reais ou Mercado Pago em pesos. Tiramos dúvidas em português pelo WhatsApp."],
      ],
      posts: ["passeios-bate-volta-saindo-de-buenos-aires", "tigre-delta-do-parana-vale-a-pena", "passeio-de-barco-delta-do-tigre", "temaiken-como-chegar-saindo-de-buenos-aires", "campanopolis-vila-medieval-buenos-aires", "dia-de-campo-em-estancia-argentina"],
    }),
    es: () => ({
      h1: "Paseos y excursiones en Buenos Aires", kind: "paseos y excursiones en Buenos Aires",
      title: "Excursiones en Buenos Aires: Tigre, Temaikèn y más",
      desc: "Excursiones desde Buenos Aires con traslado: Tigre y Delta con navegación, Temaikèn, Campanópolis y día de campo. Precios por persona y reserva online.",
      lead: "Delta del Tigre, aldea medieval, bioparque y día de campo: excursiones desde Buenos Aires, con transporte y reserva online.",
      pick: [
        ["passeio-tigre-delta-navegacao", "Tigre y Delta: medio día, con 1 hora de navegación, Puerto de Frutos y búsqueda en el hotel."],
        ["temaiken-excursao-com-transporte-e-ingresso", "Temaikèn: bioparque en Escobar, ideal para ir con chicos. Transporte y entrada incluidos, de miércoles a sábado."],
        ["campanopolis-excursao-vila-medieval", "Campanópolis: una aldea de estilo medieval hecha con materiales recuperados. Sale del Teatro Colón, de miércoles a sábado."],
        ["estancia-don-silvano-fiesta-gaucha-buenos-aires", "Estancia Don Silvano: día de campo con asado, cabalgata y danzas folclóricas, con transporte privado para 2 a 4 personas."],
        ["pacote-classico", "Paquete Clásico: City Tour de día y cena show en Catulo Tango de noche, en una sola reserva."],
      ],
      faq: [
        ["¿Qué excursión conviene con poco tiempo?", "La de Tigre y Delta dura unas 4 horas, por la mañana, y deja la tarde libre. Temaikèn y el día de campo ocupan buena parte del día."],
        ["¿Incluyen transporte?", "Sí. Tigre y el día de campo incluyen búsqueda en el hotel; Campanópolis sale del Teatro Colón."],
        ["¿Cuál es mejor para ir con chicos?", "Temaikèn, con animales, acuario y mucho espacio para caminar. En la Estancia Don Silvano, los chicos de 0 a 3 años no pagan entrada."],
      ],
    }),
    en: () => ({
      h1: "Day trips and tours from Buenos Aires", kind: "day trips from Buenos Aires",
      title: "Day trips from Buenos Aires: Tigre, estancia and more",
      desc: "Day trips from Buenos Aires with transport: Tigre and Delta boat tour, Temaikèn, Campanópolis and a gaucho day at an estancia. Book online.",
      lead: "The Tigre Delta, a medieval-style village, a biopark and a gaucho day: tours from Buenos Aires with transport and online booking.",
      pick: [
        ["passeio-tigre-delta-navegacao", "Tigre and the Delta: half a day, with a 1-hour boat ride, Puerto de Frutos market and hotel pickup."],
        ["temaiken-excursao-com-transporte-e-ingresso", "Temaikèn: a biopark in Escobar, great with children. Transport and ticket included, Wednesday to Saturday."],
        ["campanopolis-excursao-vila-medieval", "Campanópolis: a medieval-style village built from reclaimed materials. Leaves from Teatro Colón, Wednesday to Saturday."],
        ["estancia-don-silvano-fiesta-gaucha-buenos-aires", "Don Silvano ranch: a gaucho day with barbecue, horse riding and folk dancing, with private transport for 2 to 4 people."],
      ],
      faq: [
        ["Which tour is best if I'm short on time?", "Tigre and the Delta takes about 4 hours in the morning and leaves your afternoon free. Temaikèn and the ranch day take most of the day."],
        ["Is transport included?", "Yes. Tigre and the ranch day include hotel pickup; Campanópolis leaves from Teatro Colón."],
      ],
    }),
  },
  uruguay: {
    pt: (d) => ({
      h1: "Colonia del Sacramento saindo de Buenos Aires", kind: "Colonia del Sacramento",
      title: "Colonia del Sacramento saindo de Buenos Aires: preços",
      desc: `Bate-volta a Colonia del Sacramento, no Uruguai, a partir de ${d.min}: ferry de ida e volta, com ou sem almoço. Reserve online e pague com Pix.`,
      lead: `Atravesse o Rio da Prata e conheça o Uruguai em um dia: ferry de ida e volta e tempo livre no centro histórico, a partir de ${d.min}.`,
      pick: [
        ["colonia-del-sacramento", "Dia inteiro com almoço: saída às 8h ou às 10h30 e retorno de Colonia às 18h. O almoço está incluído, sem bebidas, e há opção com traslado do hotel até o porto."],
        ["colonia-del-sacramento-passeio-de-meio-dia", "Meio dia: saída às 12h30 e retorno às 20h15, para quem prefere uma manhã livre em Buenos Aires e escolher onde comer."],
      ],
      faq: [
        ["Quanto custa ir a Colonia saindo de Buenos Aires?", `Aqui, os passeios com ferry de ida e volta vão de ${d.min} a ${d.max} por pessoa, conforme inclua ou não almoço e traslado até o porto.`],
        ["Dá para conhecer Colonia em um dia?", "Sim. O centro histórico, Patrimônio Mundial da UNESCO, é compacto e se percorre a pé. As duas opções deixam tempo livre para a Calle de los Suspiros, o farol e as praças."],
        ["Preciso de documento?", "Sim. É uma viagem internacional: leve um documento válido para entrar no Uruguai e voltar à Argentina."],
        ["Tem guia no passeio?", "Não. São passeios com tempo livre: você recebe as passagens e percorre a cidade no seu ritmo."],
      ],
      posts: ["bate-volta-colonia-del-sacramento-vale-a-pena", "como-ir-de-buenos-aires-a-colonia-del-sacramento", "tigre-ou-colonia-del-sacramento", "colonia-del-sacramento-historia-cultura-uruguaia", "documentos-para-viajar-para-argentina", "bate-volta-montevideu-saindo-de-buenos-aires"],
    }),
    es: () => ({
      h1: "Excursiones a Colonia del Sacramento desde Buenos Aires", kind: "Colonia del Sacramento",
      title: "Excursión a Colonia del Sacramento desde Buenos Aires",
      desc: "Excursiones a Colonia del Sacramento desde Buenos Aires en el día: ferry de ida y vuelta, con o sin almuerzo. Precios por persona y reserva online.",
      lead: "Cruzá el Río de la Plata y conocé Uruguay en el día: ferry de ida y vuelta y tiempo libre en el casco histórico.",
      pick: [
        ["colonia-del-sacramento", "Día completo con almuerzo: salida a las 8 o a las 10:30 y regreso de Colonia a las 18. Hay opción con traslado del hotel al puerto."],
        ["colonia-del-sacramento-passeio-de-meio-dia", "Medio día: salida a las 12:30 y regreso a las 20:15, para elegir libremente dónde comer."],
      ],
      faq: [
        ["¿Se puede conocer Colonia en un día?", "Sí. El casco histórico, Patrimonio Mundial de la UNESCO, es compacto y se recorre a pie."],
        ["¿Qué documento necesito?", "Es un viaje internacional: llevá un documento válido para entrar a Uruguay y volver a la Argentina."],
        ["¿Incluye guía?", "No. Son excursiones con tiempo libre: recibís los pasajes y recorrés la ciudad a tu ritmo."],
      ],
    }),
    en: () => ({
      h1: "Colonia del Sacramento day trips from Buenos Aires", kind: "Colonia del Sacramento",
      title: "Colonia del Sacramento day trip from Buenos Aires",
      desc: "Visit Colonia del Sacramento, Uruguay, on a day trip from Buenos Aires: round-trip ferry, with or without lunch. Prices per person and online booking.",
      lead: "Cross the Río de la Plata and see Uruguay in a day: round-trip ferry and free time in the historic quarter.",
      pick: [
        ["colonia-del-sacramento", "Full day with lunch: leaves at 8 or 10:30 am, returns from Colonia at 6 pm. Hotel-to-port transfer available."],
        ["colonia-del-sacramento-passeio-de-meio-dia", "Half day: leaves at 12:30 pm and returns at 8:15 pm, with free time to choose where to eat."],
      ],
      faq: [
        ["Can I see Colonia in one day?", "Yes. The historic quarter, a UNESCO World Heritage site, is compact and easy to walk."],
        ["What documents do I need?", "This is an international trip: bring a travel document valid for entering Uruguay and returning to Argentina."],
        ["Is there a guide?", "No. These trips include free time: you get the tickets and explore at your own pace."],
      ],
    }),
  },
  // Destinos fuera de Buenos Aires: precios en pesos argentinos. Lo que se afirma sale de la ficha de cada producto.
  "puerto-iguazu": {
    pt: (d) => ({
      h1: "Cataratas do Iguaçu saindo de Puerto Iguazú", kind: "passeio às Cataratas desde Puerto Iguazú", val: "Preço", note: AR.pt,
      title: "Cataratas do Iguaçu saindo de Puerto Iguazú",
      desc: `Passeio ao lado argentino das Cataratas saindo de Puerto Iguazú, a partir de ${d.min}: regular ou em carro privativo, com ou sem Gran Aventura.`,
      lead: `Conheça o lado argentino das Cataratas em passeio regular ou em carro só para o seu grupo, com ou sem a navegação Gran Aventura. A partir de ${d.min}.`,
      pick: [["cataratas-iguacu-lado-argentino-gran-aventura", "Regular ou privativo: no regular você divide o transporte e paga por pessoa. O carro privativo tem preço total, para até 4 passageiros, e costuma compensar para famílias e grupos. A Gran Aventura é a navegação que chega perto das quedas e pode ser somada às duas modalidades."]],
      faq: [
        ["O ingresso do parque está incluído?", "Não. A entrada no Parque Nacional Iguazú é paga à parte, em todas as opções."],
        ["De onde sai o passeio?", "De Puerto Iguazú, na Argentina. Se você está hospedado em Foz do Iguaçu, escolha o passeio com saída de Foz."],
        ["O carro privativo é cobrado por pessoa?", "Não. O valor é do carro completo, de 1 a 4 passageiros. Só a Gran Aventura, quando escolhida, é somada por passageiro."],
        ["Posso contratar só a Gran Aventura?", "Não. Aqui ela é vendida junto com o passeio ao lado argentino. A atividade depende do clima e das regras de idade, saúde e segurança do operador."],
        ["Os preços valem para qualquer data?", "As tarifas regulares valem para passeios até 28/02/2027. Para datas posteriores, fale com a gente antes de reservar."],
        ["O que levar?", "Calçado confortável, roupa leve, protetor solar e capa de chuva. Com a Gran Aventura você se molha: leve uma muda de roupa."],
      ],
      posts: ["buenos-aires-e-cataratas-do-iguacu", "documentos-para-viajar-para-argentina"],
    }),
    es: (d) => ({
      h1: "Cataratas del Iguazú desde Puerto Iguazú", kind: "excursión a las Cataratas desde Puerto Iguazú", val: "Precio", note: AR.es,
      title: "Cataratas del Iguazú desde Puerto Iguazú: precios",
      desc: `Excursión al lado argentino de las Cataratas desde Puerto Iguazú, desde ${d.min}: regular o en auto privado, con o sin Gran Aventura.`,
      lead: `Conocé el lado argentino de las Cataratas en excursión regular o en un auto solo para tu grupo, con o sin la navegación Gran Aventura. Desde ${d.min}.`,
      pick: [["cataratas-iguacu-lado-argentino-gran-aventura", "Regular o privado: en la regular compartís el transporte y pagás por persona. El auto privado tiene precio total, para hasta 4 pasajeros. La Gran Aventura es la navegación que se acerca a los saltos y se puede sumar a las dos modalidades."]],
      faq: [
        ["¿La entrada al parque está incluida?", "No. El ingreso al Parque Nacional Iguazú se paga aparte en todas las opciones."],
        ["¿De dónde sale?", "De Puerto Iguazú, Argentina. Si te alojás en Foz do Iguaçu, elegí la excursión con salida desde Foz."],
        ["¿El auto privado se cobra por persona?", "No. El valor es por el auto completo, de 1 a 4 pasajeros. Solo la Gran Aventura, si la elegís, se suma por pasajero."],
        ["¿Los precios valen para cualquier fecha?", "Las tarifas regulares valen para excursiones hasta el 28/02/2027. Para fechas posteriores, consultanos antes de reservar."],
        ["¿Qué conviene llevar?", "Calzado cómodo, ropa liviana, protector solar y piloto. Con la Gran Aventura te mojás: llevá una muda de ropa."],
      ],
    }),
    en: (d) => ({
      h1: "Iguazu Falls tours from Puerto Iguazú", kind: "Iguazu Falls from Puerto Iguazú", val: "Price", note: AR.en,
      title: "Iguazu Falls tours from Puerto Iguazú: prices",
      desc: `Tour of the Argentine side of Iguazu Falls from Puerto Iguazú, from ${d.min}: shared or private car, with or without the Gran Aventura boat ride.`,
      lead: `See the Argentine side of the falls on a shared tour or in a car just for your group, with or without the Gran Aventura boat ride. From ${d.min}.`,
      pick: [["cataratas-iguacu-lado-argentino-gran-aventura", "Shared or private: on the shared tour you pay per person. The private car has one total price for up to 4 passengers. Gran Aventura is the boat ride that gets close to the falls, and you can add it to either."]],
      faq: [
        ["Is the park ticket included?", "No. Entry to Iguazú National Park is paid separately with every option."],
        ["Where does it leave from?", "Puerto Iguazú, Argentina. If you are staying in Foz do Iguaçu, choose the tour that leaves from Foz."],
        ["Is the private car priced per person?", "No. The price covers the whole car, for 1 to 4 passengers. Only the Gran Aventura boat ride is added per passenger."],
        ["Are these prices valid for any date?", "Shared tour prices are valid until February 28, 2027. For later dates, ask us before booking."],
        ["What should I bring?", "Comfortable shoes, light clothes, sunscreen and a rain jacket. You will get wet on the Gran Aventura, so pack a change of clothes."],
      ],
    }),
  },
  "foz-do-iguacu": {
    pt: (d) => ({
      h1: "Cataratas Argentinas saindo de Foz do Iguaçu", kind: "Cataratas Argentinas desde Foz", note: AR.pt,
      title: "Cataratas Argentinas saindo de Foz do Iguaçu",
      desc: `Passeio às Cataratas do lado argentino saindo de Foz do Iguaçu, a partir de ${d.min} por pessoa, com ou sem a navegação Gran Aventura.`,
      lead: `Está em Foz? Atravesse a fronteira e conheça o lado argentino das Cataratas em passeio regular, a partir de ${d.min} por pessoa.`,
      pick: [["cataratas-argentinas-gran-aventura-saida-foz", "Com ou sem Gran Aventura: o passeio regular visita as passarelas do lado argentino. A opção com Gran Aventura soma a navegação perto das quedas, para quem quer mais emoção e não se importa de se molhar. As duas pedem no mínimo 2 viajantes."]],
      faq: [
        ["O ingresso do parque está incluído?", "Não. A entrada no Parque Nacional Iguazú, na Argentina, é paga à parte."],
        ["Preciso de documento para cruzar a fronteira?", "Sim, é uma viagem internacional. Leve um documento válido para entrar na Argentina e confira antes as exigências para a sua nacionalidade."],
        ["Qual é o mínimo de pessoas?", "Dois viajantes por reserva."],
        ["De onde sai o passeio?", "De Foz do Iguaçu, no Brasil. O local de embarque é confirmado com a nossa equipe."],
        ["Até quando valem os preços?", "As tarifas publicadas valem para passeios até 28/02/2027. Para datas posteriores, consulte antes de reservar."],
      ],
      posts: ["buenos-aires-e-cataratas-do-iguacu", "documentos-para-viajar-para-argentina"],
    }),
    es: (d) => ({
      h1: "Cataratas Argentinas desde Foz do Iguaçu", kind: "Cataratas Argentinas desde Foz", note: AR.es,
      title: "Cataratas Argentinas desde Foz do Iguaçu: precios",
      desc: `Excursión al lado argentino de las Cataratas con salida desde Foz do Iguaçu, desde ${d.min} por persona, con o sin la navegación Gran Aventura.`,
      lead: `¿Estás en Foz? Cruzá la frontera y conocé el lado argentino de las Cataratas en excursión regular, desde ${d.min} por persona.`,
      pick: [["cataratas-argentinas-gran-aventura-saida-foz", "Con o sin Gran Aventura: la excursión regular recorre las pasarelas del lado argentino. La opción con Gran Aventura suma la navegación cerca de los saltos. Las dos piden un mínimo de 2 viajeros."]],
      faq: [
        ["¿La entrada al parque está incluida?", "No. El ingreso al Parque Nacional Iguazú, en Argentina, se paga aparte."],
        ["¿Necesito documento para cruzar la frontera?", "Sí, es un viaje internacional. Llevá un documento válido para entrar a la Argentina y revisá antes los requisitos de tu nacionalidad."],
        ["¿Cuál es el mínimo de personas?", "Dos viajeros por reserva."],
        ["¿De dónde sale?", "De Foz do Iguaçu, Brasil. El lugar de embarque lo confirma nuestro equipo. Si te alojás en Puerto Iguazú, elegí la excursión que sale de ahí."],
        ["¿Qué conviene llevar?", "Calzado cómodo, ropa liviana y protector solar. Con la Gran Aventura te mojás: llevá una muda de ropa."],
        ["¿Hasta cuándo valen los precios?", "Las tarifas publicadas valen para excursiones hasta el 28/02/2027. Para fechas posteriores, consultanos."],
      ],
    }),
    en: (d) => ({
      h1: "Argentine side of Iguazu Falls from Foz do Iguaçu", kind: "Argentine Falls from Foz", note: AR.en,
      title: "Iguazu Falls, Argentine side, from Foz do Iguaçu",
      desc: `Tour of the Argentine side of Iguazu Falls leaving from Foz do Iguaçu, from ${d.min} per person, with or without the Gran Aventura boat ride.`,
      lead: `Staying in Foz? Cross the border and see the Argentine side of the falls on a shared tour, from ${d.min} per person.`,
      pick: [["cataratas-argentinas-gran-aventura-saida-foz", "With or without Gran Aventura: the shared tour visits the walkways on the Argentine side. The Gran Aventura option adds a boat ride close to the falls. Both require at least 2 travelers."]],
      faq: [
        ["Is the park ticket included?", "No. Entry to Iguazú National Park, in Argentina, is paid separately."],
        ["Do I need a document to cross the border?", "Yes, this is an international trip. Bring a document valid for entering Argentina and check the requirements for your nationality first."],
        ["Is there a minimum number of people?", "Yes, two travelers per booking."],
        ["Where does it leave from?", "Foz do Iguaçu, Brazil. Our team confirms the meeting point. If you are staying in Puerto Iguazú, choose the tour that leaves from there."],
        ["What should I bring?", "Comfortable shoes, light clothes and sunscreen. You will get wet on the Gran Aventura, so pack a change of clothes."],
        ["How long are these prices valid?", "Published prices are valid for tours until February 28, 2027. For later dates, ask us before booking."],
      ],
    }),
  },
  "el-calafate": {
    pt: (d) => ({
      h1: "Glaciar Perito Moreno saindo de El Calafate", kind: "passeio ao Perito Moreno", val: "Por adulto", note: AR.pt,
      title: "Glaciar Perito Moreno: passeio desde El Calafate",
      desc: `Passeio regular à geleira Perito Moreno saindo de El Calafate, a partir de ${d.min} por adulto, com visita às passarelas do Parque Los Glaciares.`,
      lead: `Veja de perto uma das paisagens mais marcantes da Patagônia: passeio regular saindo de El Calafate, a partir de ${d.min} por adulto.`,
      pick: [["glaciar-perito-moreno-el-calafate", "Passeio regular ao Perito Moreno: excursão em grupo até o Parque Nacional Los Glaciares, com tempo nas passarelas para ver a geleira de diferentes ângulos. É a opção mais simples para uma primeira visita."]],
      faq: [
        ["O ingresso do parque está incluído?", "Não. A entrada no Parque Nacional Los Glaciares e o Safari Náutico são pagos à parte."],
        ["Quanto custa para crianças?", "Crianças de 3 a 12 anos têm tarifa reduzida. Para menores de 3 anos, consulte a nossa equipe."],
        ["Dá para ver o gelo se desprender?", "Pode acontecer, mas não há como garantir: depende da natureza. Reserve um tempo nas passarelas para observar com calma."],
        ["Que roupa levar?", "Roupa em camadas, corta-vento, calçado confortável e protetor solar. O tempo na Patagônia muda ao longo do dia."],
        ["Até quando valem os preços?", "A tarifa publicada vale de 01/01/2027 a 31/05/2027. Para outras datas, fale com a gente."],
      ],
      posts: ["buenos-aires-e-ushuaia-el-calafate", "documentos-para-viajar-para-argentina"],
    }),
    es: (d) => ({
      h1: "Glaciar Perito Moreno desde El Calafate", kind: "excursión al Perito Moreno", val: "Por adulto", note: AR.es,
      title: "Glaciar Perito Moreno desde El Calafate: precios",
      desc: `Excursión regular al Glaciar Perito Moreno desde El Calafate, desde ${d.min} por adulto, con visita a las pasarelas del Parque Los Glaciares.`,
      lead: `Conocé uno de los paisajes más impactantes de la Patagonia: excursión regular desde El Calafate, desde ${d.min} por adulto.`,
      pick: [["glaciar-perito-moreno-el-calafate", "Excursión regular al Perito Moreno: salida en grupo al Parque Nacional Los Glaciares, con tiempo en las pasarelas para ver el glaciar desde distintos ángulos."]],
      faq: [
        ["¿La entrada al parque está incluida?", "No. El ingreso al Parque Nacional Los Glaciares y el Safari Náutico se pagan aparte."],
        ["¿Cuánto pagan los chicos?", "De 3 a 12 años tienen tarifa reducida. Para menores de 3 años, consultanos."],
        ["¿Se ven desprendimientos de hielo?", "Puede pasar, pero no se puede garantizar: depende de la naturaleza."],
        ["¿Qué ropa llevar?", "Ropa en capas, rompeviento, calzado cómodo y protector solar: el tiempo en la Patagonia cambia durante el día."],
        ["¿Hasta cuándo valen los precios?", "La tarifa publicada vale del 01/01/2027 al 31/05/2027. Para otras fechas, consultanos."],
      ],
    }),
    en: (d) => ({
      h1: "Perito Moreno Glacier tour from El Calafate", kind: "Perito Moreno Glacier", val: "Per adult", note: AR.en,
      title: "Perito Moreno Glacier tour from El Calafate",
      desc: `Shared tour to the Perito Moreno Glacier from El Calafate, from ${d.min} per adult, with time on the walkways of Los Glaciares National Park.`,
      lead: `One of the most striking landscapes in Patagonia: a shared tour from El Calafate, from ${d.min} per adult.`,
      pick: [["glaciar-perito-moreno-el-calafate", "Shared tour to Perito Moreno: a group trip to Los Glaciares National Park, with time on the walkways to see the glacier from different angles."]],
      faq: [
        ["Is the park ticket included?", "No. Entry to Los Glaciares National Park and the Safari Náutico boat ride are paid separately."],
        ["Is there a children's price?", "Yes, a reduced price for ages 3 to 12. For children under 3, ask our team."],
        ["Will I see ice breaking off?", "It may happen, but nobody can guarantee it. Allow some time on the walkways to watch the glacier."],
        ["What should I wear?", "Layers, a windbreaker, comfortable shoes and sunscreen: Patagonian weather changes during the day."],
        ["How long are these prices valid?", "The published price is valid from January 1 to May 31, 2027."],
      ],
    }),
  },
};

// Nombres para el menú del pie: enlaces de texto a las páginas que venden, desde todas las páginas del sitio.
const FOOT = {
  pt: { "show-de-tango": "Shows de tango", "city-tour": "City tour", paseos: "Passeios e excursões", uruguay: "Colonia del Sacramento" },
  es: { "show-de-tango": "Shows de tango", "city-tour": "City tour", paseos: "Excursiones", uruguay: "Colonia del Sacramento" },
  en: { "show-de-tango": "Tango shows", "city-tour": "City tours", paseos: "Day trips", uruguay: "Colonia del Sacramento" },
};
export const footLinks = (lang) => Object.entries(FOOT[langKey(lang)]).map(([slug, label]) => [`/paquetes/categoria/${slug}/`, label]);

const SIGN = { BRL: "R$", ARS: "AR$", USD: "US$", EUR: "€" };
const money = (c, cur) => `${SIGN[cur] || cur} ${(c / 100).toLocaleString("pt-BR", c % 100 ? { minimumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;

// list: productos publicados de la categoría (con título y dirección en el idioma de la página). ptSlug: id → dirección en portugués.
// Devuelve null si la categoría no tiene textos propios o no hay nada publicado.
export function landing(slug, lang, list, ptSlug) {
  const k = langKey(lang), make = PAGES[slug]?.[k];
  if (!make || !list.length) return null;
  const all = list;
  list = list.filter((p) => !eventDay(p)); // Réveillon y otras fechas únicas: no cuentan para "9 opções a partir de…"
  if (!list.length) return null;
  // "A partir de": sin contar los traslados, que no son un paseo ni un show.
  const cents = list.filter((p) => !/trasl|transfer/i.test(p.title)).flatMap((p) => { const o = optionsOf(p).map((x) => x.cents).filter((n) => n > 0); return o.length ? o : [priceCents(p.price)]; }).filter((n) => n > 0);
  if (!cents.length) return null;
  // Con precios en monedas distintas no hay un "a partir de" posible: queda la página genérica.
  const curs = new Set(list.map((p) => priceCurrency(null, optionsOf(p)[0]?.price || p.price)));
  if (curs.size > 1) return null;
  const cur = [...curs][0];
  const P = make({ n: list.length, min: money(Math.min(...cents), cur), max: money(Math.max(...cents), cur) });
  const by = new Map(all.map((p) => [ptSlug.get(p.id) || p.slug, p]));
  return { ...P, k, pick: P.pick.filter(([s]) => by.has(s)).map(([s, text]) => ({ p: by.get(s), text })), posts: P.posts || [] };
}

const H2 = "m-0 mb-6 font-display text-h3 font-semibold text-ink";
// Debajo de las tarjetas: precios, cómo elegir, preguntas y notas del blog. posts: [{ slug, title }] ya publicadas.
export function landingBody(P, list, posts = []) {
  const t = T[P.k], pt = P.k === "pt", link = (p) => `<a href="/paquetes/${esc(p.slug)}/" class="font-semibold text-primary underline-offset-4 hover:underline">${esc(p.title)}</a>`;
  // Las opciones y sus notas están escritas en portugués en el panel: en otro idioma se muestra una fila por producto.
  const rows = list.flatMap((p) => {
    const o = pt ? optionsOf(p) : [];
    if (o.length > 1) return o.map((x, i) => `<tr class="border-t border-ink/10"><th scope="row" class="px-4 py-3 text-left font-normal">${i ? `<span class="sr-only">${esc(p.title)}: </span>` : `${link(p)}<br>`}<span class="text-ink">${esc(x.name)}</span></th><td class="whitespace-nowrap px-4 py-3 font-semibold text-ink">${esc(x.price || t.ask)}</td><td class="px-4 py-3 text-mute">${esc(x.note || "–")}</td></tr>`);
    const multi = optionsOf(p).length > 1;
    return [`<tr class="border-t border-ink/10"><th scope="row" class="px-4 py-3 text-left font-normal">${link(p)}</th><td class="whitespace-nowrap px-4 py-3 font-semibold text-ink">${p.price ? (multi ? t.from : "") + esc(p.price) + (flatUpTo(p) ? `<span class="block whitespace-normal text-sm font-normal text-mute">${esc(unitLabel(p, labels(`<html lang="${P.k}">`)))}</span>` : "") : t.ask}</td><td class="px-4 py-3 text-mute">${esc(p.excerpt || "–")}</td></tr>`];
  }).join("");
  const table = `<section class="mt-20 scroll-mt-24" id="precos"><h2 class="${H2}">${esc(t.price(P.kind))}</h2><div class="overflow-x-auto rounded-lg border border-ink/15 focus-visible:outline-3 focus-visible:outline-primary" tabindex="0" role="region" aria-label="${esc(t.price(P.kind))}"><table class="w-full min-w-[36rem] border-collapse text-left text-[0.95rem]"><thead><tr class="bg-mist text-sm text-mute"><th scope="col" class="px-4 py-3">${t.p}</th><th scope="col" class="px-4 py-3">${P.val || t.val}</th><th scope="col" class="px-4 py-3">${t.inc}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="m-0 mt-4 text-sm text-mute">${P.note || t.note}</p></section>`;
  const choose = P.pick.length ? `<section class="mt-20 max-w-3xl"><h2 class="${H2}">${t.choose}</h2><ul class="m-0 grid list-none gap-5 p-0">${P.pick.map(({ p, text }) => { const i = text.indexOf(": "); return `<li class="leading-relaxed text-ink"><a href="/paquetes/${esc(p.slug)}/" class="font-semibold text-primary underline-offset-4 hover:underline">${esc(text.slice(0, i))}</a>${esc(text.slice(i))}</li>`; }).join("")}</ul></section>` : "";
  const faq = `<section class="mt-20 max-w-3xl"><h2 class="${H2}">${t.faq}</h2><div class="border-t border-ink/20">${P.faq.map(([q, a]) => `<details class="group border-b border-ink/20"><summary class="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-semibold text-ink [&::-webkit-details-marker]:hidden">${esc(q)}<span aria-hidden="true" class="tw-plus"></span></summary><p class="m-0 max-w-2xl pb-6 pr-10 leading-relaxed text-mute">${esc(a)}</p></details>`).join("")}</div></section>`;
  const read = posts.length && t.read ? `<section class="mt-20"><h2 class="${H2}">${t.read}</h2><ul class="m-0 grid list-none gap-x-10 gap-y-3 p-0 sm:grid-cols-2">${posts.map((x) => `<li><a href="/blog/${esc(x.slug)}/" class="tw-link font-semibold text-primary">${esc(x.title)}</a></li>`).join("")}</ul></section>` : "";
  return table + choose + faq + read;
}

// Datos estructurados: la página, la lista de productos, la ruta de navegación y las preguntas.
export function landingLd(env, P, list, path, lang) {
  const at = (x) => (P.k === "pt" ? x : langPathOf(P.k, x)), url = siteUrl(env) + at(path);
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", "@id": url + "#page", url, name: P.h1, description: P.desc, inLanguage: lang, isPartOf: { "@id": `${siteUrl(env)}/#website` }, about: { "@type": "Thing", name: P.h1 }, provider: { "@type": "TravelAgency", "@id": `${siteUrl(env)}/#organization`, name: BRAND }, mainEntity: { "@id": url + "#list" } },
    { "@type": "ItemList", "@id": url + "#list", numberOfItems: list.length, itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: absUrl(env, at(`/paquetes/${p.slug}/`)) })) },
    breadcrumbLd(env, [{ name: T[P.k].home, path: at("/") }, { name: T[P.k].all, path: at("/paquetes/") }, { name: P.h1, path: at(path) }]),
    { "@type": "FAQPage", "@id": url + "#faq", mainEntity: P.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ] };
}
