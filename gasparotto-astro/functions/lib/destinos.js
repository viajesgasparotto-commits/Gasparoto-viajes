// Textos de las páginas de destino (Bariloche, Mendoza, Santiago…). Misma forma que PAGES en landing.js: los precios, la tabla y los enlaces
// salen del panel; acá van solo textos, y solo con datos que figuran en las fichas. Si un producto cambia mucho, revisar su línea acá.
const NOTA = {
  pt: { val: "Preço", note: "Preços em reais, por pessoa, exceto onde diz “total do veículo”. A disponibilidade de cada dia aparece no calendário de cada página." },
  es: { val: "Precio", note: "Precios por persona, salvo donde dice “total del vehículo”. La disponibilidad de cada día figura en el calendario de cada página." },
  en: { val: "Price", note: "Prices per person unless marked as total per vehicle. Each page has a calendar with the available dates." },
};
const con = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, (d) => ({ ...NOTA[k], ...f(d) })]));

export const DESTINOS = {
  bariloche: con({
    pt: (d) => ({
      h1: "Passeios em Bariloche", kind: "passeios em Bariloche", title: "Passeios em Bariloche: preços e reserva online",
      desc: `Circuito Chico, Cerro Catedral, Rota dos Sete Lagos e navegação no Nahuel Huapi: ${d.n} passeios em Bariloche a partir de ${d.min}. Reserve com Pix.`,
      lead: `${d.n} opções em Bariloche, a partir de ${d.min} por pessoa: circuitos por terra, dias inteiros pelos lagos, navegações e pacotes com traslado.`,
      pick: [
        ["circuito-chico-bariloche-regular-e-privativo", "Circuito Chico: lagos, bosques e mirantes. É o passeio curto clássico, bom para o primeiro dia. A subida ao Cerro Campanario é paga à parte."],
        ["cerro-catedral-bariloche-regular-e-privativo", "Cerro Catedral: vai até a base da montanha. Teleféricos, passes de esqui e equipamentos não estão incluídos."],
        ["san-martin-de-los-andes-pela-rota-dos-sete-lagos", "Rota dos Sete Lagos: a estrada panorâmica até San Martín de los Andes."],
        ["cerro-tronador-e-ventisquero-negro-bariloche", "Cerro Tronador: dentro do Parque Nacional Nahuel Huapi, com o Ventisquero Negro."],
        ["isla-victoria-e-bosque-de-arrayanes-bariloche", "Isla Victoria e Bosque de Arrayanes: navegação pelo lago Nahuel Huapi, com ou sem traslado até o porto."],
        ["puerto-blest-e-cascata-los-cantaros-bariloche", "Puerto Blest: navegação até a região de Los Cántaros, com extensão opcional ao Lago Frías."],
        ["villa-traful-full-day-passeio-desde-bariloche", "Villa Traful: vila à beira do lago, com quatro horas livres na modalidade regular. Sai às terças, quintas e sábados."],
        ["el-bolson-e-lago-puelo-excursao-desde-bariloche", "El Bolsón e Lago Puelo: montanhas, bosques e lago, com saídas às quintas e aos sábados."],
        ["pacotes-de-passeios-e-traslados-bariloche", "Pacotes: juntam traslados e Circuito Chico com Catedral, Tronador ou Sete Lagos."],
      ],
      faq: [
        ["Quanto custam os passeios em Bariloche?", `Os passeios regulares para adultos começam em ${d.min} por pessoa. Os circuitos curtos são os mais baratos; navegações e guias em outro idioma custam mais. Os privativos têm preço total por veículo.`],
        ["Qual a diferença entre regular e privativo?", "No regular você divide o veículo com outros viajantes e paga por pessoa. No privativo o carro é só do seu grupo e o preço é o total, conforme a quantidade de pessoas e a zona do hotel."],
        ["Tem guia em português?", "Os passeios regulares são em espanhol ou inglês. Nos privativos você pode escolher outros idiomas, entre eles o português."],
        ["As entradas estão incluídas?", "Não. A entrada do Parque Nacional, a taxa portuária das navegações e as subidas aos cerros são pagas à parte. Cada página traz a lista do que não inclui."],
      ],
      posts: ["o-que-fazer-em-bariloche", "circuito-chico-bariloche", "rota-dos-sete-lagos", "buenos-aires-ou-bariloche", "buenos-aires-e-bariloche-ou-mendoza-roteiro"],
    }),
    es: (d) => ({
      h1: "Excursiones en Bariloche", kind: "excursiones en Bariloche", title: "Excursiones en Bariloche: precios y reserva online",
      desc: `Circuito Chico, Cerro Catedral, Ruta de los Siete Lagos y navegaciones por el Nahuel Huapi: ${d.n} excursiones en Bariloche con reserva online.`,
      lead: "Circuitos por tierra, días completos por los lagos, navegaciones y paquetes con traslado, en modalidad regular o privada.",
      pick: [
        ["circuito-chico-bariloche-regular-e-privativo", "Circuito Chico: lagos, bosques y miradores. Es el paseo corto clásico. La subida al Cerro Campanario se paga aparte."],
        ["cerro-catedral-bariloche-regular-e-privativo", "Cerro Catedral: llega hasta la base. Los medios de elevación, pases y equipos no están incluidos."],
        ["san-martin-de-los-andes-pela-rota-dos-sete-lagos", "Ruta de los Siete Lagos: el camino panorámico hasta San Martín de los Andes."],
        ["cerro-tronador-e-ventisquero-negro-bariloche", "Cerro Tronador: dentro del Parque Nacional Nahuel Huapi, con el Ventisquero Negro."],
        ["isla-victoria-e-bosque-de-arrayanes-bariloche", "Isla Victoria y Bosque de Arrayanes: navegación por el Nahuel Huapi, con o sin traslado al puerto."],
        ["puerto-blest-e-cascata-los-cantaros-bariloche", "Puerto Blest: navegación a la zona de Los Cántaros, con extensión opcional al Lago Frías."],
        ["villa-traful-full-day-passeio-desde-bariloche", "Villa Traful: pueblo a orillas del lago, con cuatro horas libres en la modalidad regular."],
        ["pacotes-de-passeios-e-traslados-bariloche", "Paquetes: juntan traslados y Circuito Chico con Catedral, Tronador o Siete Lagos."],
      ],
      faq: [
        ["¿Qué diferencia hay entre regular y privado?", "En la regular compartís el vehículo y pagás por persona. En la privada el vehículo es solo para tu grupo y el precio es el total, según la cantidad de personas y la zona del hotel."],
        ["¿Las entradas están incluidas?", "No. La entrada al Parque Nacional, la tasa portuaria de las navegaciones y las subidas a los cerros se pagan aparte."],
        ["¿En qué idioma son las excursiones?", "Las regulares son en español o en inglés. En las privadas se puede pedir portugués, alemán, italiano o francés."],
      ],
    }),
    en: (d) => ({
      h1: "Tours in Bariloche", kind: "tours in Bariloche", title: "Bariloche tours: prices and online booking",
      desc: `Circuito Chico, Cerro Catedral, the Seven Lakes Road and boat trips on Nahuel Huapi: ${d.n} Bariloche tours with online booking.`,
      lead: "Short drives, full days around the lakes, boat trips and packages with transfers, shared or private.",
      pick: [
        ["circuito-chico-bariloche-regular-e-privativo", "Circuito Chico: lakes, forests and viewpoints on the classic short tour. The Cerro Campanario chairlift is extra."],
        ["cerro-catedral-bariloche-regular-e-privativo", "Cerro Catedral: goes to the base of the mountain. Lifts, ski passes and equipment are not included."],
        ["san-martin-de-los-andes-pela-rota-dos-sete-lagos", "Seven Lakes Road: the scenic route to San Martín de los Andes."],
        ["cerro-tronador-e-ventisquero-negro-bariloche", "Cerro Tronador: inside Nahuel Huapi National Park, with the Ventisquero Negro glacier."],
        ["isla-victoria-e-bosque-de-arrayanes-bariloche", "Isla Victoria and Arrayanes Forest: a boat trip on Lake Nahuel Huapi, with or without transfer."],
        ["puerto-blest-e-cascata-los-cantaros-bariloche", "Puerto Blest: a boat trip to the Los Cántaros area, with an optional extension to Lago Frías."],
        ["pacotes-de-passeios-e-traslados-bariloche", "Packages: transfers and Circuito Chico combined with Catedral, Tronador or the Seven Lakes."],
      ],
      faq: [
        ["What is the difference between shared and private tours?", "On a shared tour you pay per person. On a private one the vehicle is only for your group and the price is the total, depending on group size and hotel area."],
        ["Are entrance fees included?", "No. National Park tickets, port fees and lifts are paid separately."],
        ["Are the tours in English?", "Shared tours are available in Spanish or English. Private tours can also be booked in other languages."],
      ],
    }),
  }),

  mendoza: con({
    pt: (d) => ({
      h1: "Passeios em Mendoza", kind: "passeios em Mendoza", title: "Passeios em Mendoza: vinícolas, Andes e preços",
      desc: `Vinícolas e olivais, Alta Montanha, Cânion do Atuel e city tour: passeios em Mendoza a partir de ${d.min} por pessoa. Reserve online e pague com Pix.`,
      lead: `Vinho, azeite e a Cordilheira dos Andes: ${d.n} passeios em Mendoza, a partir de ${d.min} por pessoa, em grupo ou com veículo privativo.`,
      pick: [
        ["bodegas-e-oliveiras-mendoza", "Bodegas e Oliveiras: a visita às vinícolas e aos produtores de azeite. No regular, o preço é por pessoa; no privativo, entradas e degustações são pagas à parte."],
        ["alta-montanha-e-puente-del-inca-mendoza", "Alta Montanha: dia inteiro pelos Andes, com a Puente del Inca e as paisagens da rota internacional."],
        ["canion-do-atuel-e-san-rafael-mendoza", "Cânion do Atuel: dia inteiro até San Rafael e as formações rochosas do cânion."],
        ["city-tour-mendoza-e-arredores", "City Tour: praças, áreas verdes e arredores da cidade. Boa opção para o dia da chegada."],
      ],
      faq: [
        ["Quanto custa um passeio em Mendoza?", `Em grupo, os preços vão de ${d.min} a ${d.max} por pessoa. No privativo o valor é o total do veículo e muda conforme a quantidade de passageiros.`],
        ["Quais passeios fazer em Mendoza em 3 dias?", "Uma sugestão: um dia para vinícolas e olivais, um dia inteiro na Alta Montanha e o terceiro para o city tour ou o Cânion do Atuel, que também ocupa o dia todo."],
        ["O almoço está incluído?", "Não. Nos passeios de dia inteiro o almoço é pago à parte, assim como as entradas que não aparecem na lista de incluídos."],
        ["O passeio às vinícolas inclui degustação?", "Na opção regular as visitas seguem o roteiro do passeio. Na privativa você contrata o transporte, e as entradas e degustações são pagas em cada vinícola."],
      ],
      posts: ["vinicolas-em-mendoza", "alta-montanha-mendoza", "buenos-aires-ou-mendoza", "buenos-aires-e-bariloche-ou-mendoza-roteiro", "malbec-argentino-como-escolher", "como-levar-vinho-da-argentina-para-o-brasil"],
    }),
    es: () => ({
      h1: "Excursiones en Mendoza", kind: "excursiones en Mendoza", title: "Excursiones en Mendoza: bodegas, Andes y precios",
      desc: "Bodegas y olivares, Alta Montaña, Cañón del Atuel y city tour en Mendoza: excursiones regulares o privadas, con precios claros y reserva online.",
      lead: "Vino, aceite de oliva y la cordillera de los Andes, en excursión compartida o con vehículo privado.",
      pick: [
        ["bodegas-e-oliveiras-mendoza", "Bodegas y olivares: visita a bodegas y productores locales. En la privada, las entradas y degustaciones se pagan aparte."],
        ["alta-montanha-e-puente-del-inca-mendoza", "Alta Montaña: día completo por los Andes, con el Puente del Inca."],
        ["canion-do-atuel-e-san-rafael-mendoza", "Cañón del Atuel: día completo a San Rafael y las formaciones rocosas del cañón."],
        ["city-tour-mendoza-e-arredores", "City Tour: plazas, espacios verdes y alrededores de la ciudad."],
      ],
      faq: [
        ["¿Cómo se cobran las excursiones privadas?", "El precio es el total del vehículo y cambia según la cantidad de pasajeros. Las regulares se cobran por persona."],
        ["¿El almuerzo está incluido?", "No. En las excursiones de día completo se paga aparte, igual que las entradas no indicadas."],
        ["¿Qué hacer en Mendoza en 3 días?", "Una idea: un día de bodegas y olivares, un día completo en Alta Montaña y el tercero para el city tour o el Cañón del Atuel."],
      ],
    }),
    en: () => ({
      h1: "Tours in Mendoza", kind: "tours in Mendoza", title: "Mendoza tours: wineries, Andes and prices",
      desc: "Wineries and olive groves, the high Andes, Atuel Canyon and a city tour in Mendoza: shared or private tours with clear prices and online booking.",
      lead: "Wine, olive oil and the Andes, on a shared tour or with a private vehicle.",
      pick: [
        ["bodegas-e-oliveiras-mendoza", "Wineries and olive groves: visits to wineries and local producers. On the private option, entrance and tastings are extra."],
        ["alta-montanha-e-puente-del-inca-mendoza", "High Andes: a full day in the mountains, with Puente del Inca."],
        ["canion-do-atuel-e-san-rafael-mendoza", "Atuel Canyon: a full day to San Rafael and the canyon's rock formations."],
        ["city-tour-mendoza-e-arredores", "City Tour: squares, green spaces and the surroundings of the city."],
      ],
      faq: [
        ["How are private tours priced?", "The price is the total per vehicle and depends on the number of passengers. Shared tours are charged per person."],
        ["Is lunch included?", "No. On full-day tours lunch is paid separately, as are entrance fees not listed."],
        ["What can I do in Mendoza in 3 days?", "One idea: a day of wineries and olive groves, a full day in the high Andes, and a third day for the city tour or Atuel Canyon."],
      ],
    }),
  }),

  ushuaia: con({
    pt: (d) => ({
      h1: "Passeios em Ushuaia", kind: "passeios em Ushuaia", title: "Passeios em Ushuaia: Trem do Fim do Mundo e preços",
      desc: `Parque Nacional Terra do Fogo com ou sem trem, lagos Escondido e Fagnano e Laguna Esmeralda: passeios em Ushuaia a partir de ${d.min} por pessoa.`,
      lead: `O Fim do Mundo em ${d.n} passeios, a partir de ${d.min} por pessoa: parque nacional, lagos e uma trilha até a Laguna Esmeralda.`,
      pick: [
        ["parque-nacional-terra-do-fogo-com-ou-sem-trem-do-fim-do-mundo", "Parque Nacional Terra do Fogo: o passeio clássico. Você escolhe com ou sem o bilhete do Trem do Fim do Mundo."],
        ["lagos-escondido-e-fagnano-ushuaia", "Lagos Escondido e Fagnano: saída de manhã ou à tarde, com ou sem entrada à estância."],
        ["trekking-laguna-esmeralda-ushuaia", "Laguna Esmeralda: para quem gosta de caminhar, uma trilha pela natureza da Terra do Fogo."],
      ],
      faq: [
        ["Quanto custam os passeios em Ushuaia?", `De ${d.min} a ${d.max} por adulto, conforme o passeio e se inclui trem ou entrada à estância.`],
        ["A entrada do Parque Nacional está incluída?", "Não. O ingresso ao Parque Nacional Terra do Fogo é pago à parte, nas duas opções."],
        ["Dá para fazer o parque sem o trem?", "Sim. O passeio ao parque é vendido com ou sem o Trem do Fim do Mundo; na tabela você vê a diferença de preço."],
        ["Crianças pagam?", "No parque nacional, a tarifa publicada é para adultos a partir de 13 anos. Para crianças de 4 a 12 anos, fale com a equipe antes de reservar."],
      ],
      posts: ["o-que-fazer-em-ushuaia", "trem-do-fim-do-mundo-vale-a-pena", "buenos-aires-e-ushuaia-el-calafate", "o-que-fazer-em-el-calafate"],
    }),
    es: () => ({
      h1: "Excursiones en Ushuaia", kind: "excursiones en Ushuaia", title: "Excursiones en Ushuaia: precios y reserva online",
      desc: "Parque Nacional Tierra del Fuego con o sin Tren del Fin del Mundo, lagos Escondido y Fagnano y trekking a la Laguna Esmeralda, en Ushuaia.",
      lead: "El Fin del Mundo en tres excursiones: parque nacional, lagos y una caminata a la Laguna Esmeralda.",
      pick: [
        ["parque-nacional-terra-do-fogo-com-ou-sem-trem-do-fim-do-mundo", "Parque Nacional Tierra del Fuego: el clásico, con o sin el Tren del Fin del Mundo."],
        ["lagos-escondido-e-fagnano-ushuaia", "Lagos Escondido y Fagnano: salida de mañana o de tarde, con o sin entrada a la estancia."],
        ["trekking-laguna-esmeralda-ushuaia", "Laguna Esmeralda: para quien disfruta caminar por la naturaleza."],
      ],
      faq: [
        ["¿La entrada al Parque Nacional está incluida?", "No. Se paga aparte, con o sin tren."],
        ["¿Se puede hacer el parque sin el tren?", "Sí. La excursión se vende con o sin el Tren del Fin del Mundo."],
        ["¿Los chicos pagan?", "En el parque nacional la tarifa publicada es para adultos desde los 13 años. Para chicos de 4 a 12, consultá antes de reservar."],
      ],
    }),
    en: () => ({
      h1: "Tours in Ushuaia", kind: "tours in Ushuaia", title: "Ushuaia tours: prices and online booking",
      desc: "Tierra del Fuego National Park with or without the End of the World Train, Escondido and Fagnano lakes, and the Laguna Esmeralda hike in Ushuaia.",
      lead: "The End of the World in three tours: the national park, the lakes and a hike to Laguna Esmeralda.",
      pick: [
        ["parque-nacional-terra-do-fogo-com-ou-sem-trem-do-fim-do-mundo", "Tierra del Fuego National Park: the classic tour, with or without the End of the World Train."],
        ["lagos-escondido-e-fagnano-ushuaia", "Escondido and Fagnano lakes: morning or afternoon departure, with or without entry to the estancia."],
        ["trekking-laguna-esmeralda-ushuaia", "Laguna Esmeralda: for those who enjoy hiking in nature."],
      ],
      faq: [
        ["Is the National Park ticket included?", "No. It is paid separately, with or without the train."],
        ["Can I visit the park without the train?", "Yes. The tour is sold with or without the End of the World Train."],
        ["What about children?", "The published National Park price is for adults aged 13 and over. For children aged 4 to 12, ask us before booking."],
      ],
    }),
  }),

  "el-calafate": con({
    pt: (d) => ({
      h1: "Passeios em El Calafate", kind: "passeios em El Calafate", title: "Passeios em El Calafate: Perito Moreno e preços",
      desc: `Passarelas, minitrekking, Big Ice e navegação entre glaciares: ${d.n} passeios em El Calafate a partir de ${d.min}, com ou sem traslado. Reserve online.`,
      lead: `O Glaciar Perito Moreno visto das passarelas, do barco ou caminhando no gelo: ${d.n} passeios em El Calafate, a partir de ${d.min} por pessoa.`,
      pick: [
        ["glaciar-perito-moreno-el-calafate", "Perito Moreno pelas passarelas: o passeio essencial. Dá para somar a navegação Safari Náutico."],
        ["safari-azul-caminhe-junto-ao-perito-moreno", "Safari Azul: uma caminhada próxima ao glaciar, para idades de 6 a 70 anos."],
        ["minitrekking-no-glaciar-perito-moreno-el-calafate", "Minitrekking: caminhada sobre o gelo. O Minitrekking vai dos 8 aos 65 anos e o Minitrekking 2, dos 12 aos 60."],
        ["big-ice-trekking-no-glaciar-perito-moreno", "Big Ice: a experiência de gelo mais exigente, para pessoas de 18 a 50 anos."],
        ["todo-glaciares-navegacao-em-el-calafate", "Todo Glaciares: navegação com categorias Classic, Menu Refugio e Captain Club."],
        ["glaciares-gourmet-navegacao-em-el-calafate", "Glaciares Gourmet: navegação em categoria Classic ou Premium, com ou sem box lunch."],
        ["mayo-spirit-trek-el-calafate", "Mayo Spirit Trek: caminhada pelas paisagens da região, com ou sem traslado."],
      ],
      faq: [
        ["Quanto custa visitar o Perito Moreno?", `Os passeios em El Calafate vão de ${d.min} a ${d.max} por adulto. A visita às passarelas é a mais econômica; caminhar no gelo e navegar entre os glaciares custa mais.`],
        ["A entrada do Parque Nacional Los Glaciares está incluída?", "Não. Ela é paga à parte nos passeios ao Perito Moreno."],
        ["Existe limite de idade para caminhar no gelo?", "Sim. Minitrekking: 8 a 65 anos. Minitrekking 2: 12 a 60. Big Ice: 18 a 50. Para quem não se encaixa, há o Safari Azul (6 a 70 anos) e as passarelas."],
        ["Preciso contratar o traslado?", "Muitos passeios são vendidos com ou sem traslado. Se você não vai alugar carro, escolha a opção com traslado."],
      ],
      posts: ["o-que-fazer-em-el-calafate", "minitrekking-ou-big-ice-perito-moreno", "el-chalten-saindo-de-el-calafate", "torres-del-paine-saindo-de-el-calafate", "buenos-aires-e-ushuaia-el-calafate"],
    }),
    es: (d) => ({
      h1: "Excursiones en El Calafate", kind: "excursiones en El Calafate", title: "Excursiones en El Calafate: Perito Moreno y precios",
      desc: `Pasarelas, minitrekking, Big Ice y navegación entre glaciares: ${d.n} excursiones en El Calafate, con o sin traslado y reserva online.`,
      lead: "El Glaciar Perito Moreno desde las pasarelas, desde el barco o caminando sobre el hielo.",
      pick: [
        ["glaciar-perito-moreno-el-calafate", "Perito Moreno por las pasarelas: la visita esencial, con opción de sumar el Safari Náutico."],
        ["safari-azul-caminhe-junto-ao-perito-moreno", "Safari Azul: una caminata junto al glaciar, de 6 a 70 años."],
        ["minitrekking-no-glaciar-perito-moreno-el-calafate", "Minitrekking: caminata sobre el hielo. De 8 a 65 años; el Minitrekking 2, de 12 a 60."],
        ["big-ice-trekking-no-glaciar-perito-moreno", "Big Ice: la experiencia más exigente, de 18 a 50 años."],
        ["todo-glaciares-navegacao-em-el-calafate", "Todo Glaciares: navegación con categorías Classic, Menú Refugio y Captain Club."],
        ["glaciares-gourmet-navegacao-em-el-calafate", "Glaciares Gourmet: navegación Classic o Premium, con o sin box lunch."],
      ],
      faq: [
        ["¿La entrada al Parque Nacional Los Glaciares está incluida?", "No. Se paga aparte en las excursiones al Perito Moreno."],
        ["¿Hay límite de edad para caminar sobre el hielo?", "Sí. Minitrekking: 8 a 65 años. Minitrekking 2: 12 a 60. Big Ice: 18 a 50."],
        ["¿Necesito traslado?", "Muchas excursiones se venden con o sin traslado. Si no vas a alquilar auto, elegí la opción que lo incluye."],
      ],
    }),
    en: (d) => ({
      h1: "Tours in El Calafate", kind: "tours in El Calafate", title: "El Calafate tours: Perito Moreno and prices",
      desc: `Walkways, Minitrekking, Big Ice and boat trips among glaciers: ${d.n} El Calafate tours, with or without transfer, and online booking.`,
      lead: "See the Perito Moreno Glacier from the walkways, from a boat or by walking on the ice.",
      pick: [
        ["glaciar-perito-moreno-el-calafate", "Perito Moreno walkways: the essential visit, with the option to add the Safari Náutico boat trip."],
        ["safari-azul-caminhe-junto-ao-perito-moreno", "Safari Azul: a walk beside the glacier, for ages 6 to 70."],
        ["minitrekking-no-glaciar-perito-moreno-el-calafate", "Minitrekking: a walk on the ice for ages 8 to 65; Minitrekking 2 is for ages 12 to 60."],
        ["big-ice-trekking-no-glaciar-perito-moreno", "Big Ice: the most demanding ice trek, for ages 18 to 50."],
        ["todo-glaciares-navegacao-em-el-calafate", "Todo Glaciares: a boat trip with Classic, Menu Refugio and Captain Club categories."],
        ["glaciares-gourmet-navegacao-em-el-calafate", "Glaciares Gourmet: a Classic or Premium boat trip, with or without a box lunch."],
      ],
      faq: [
        ["Is the Los Glaciares National Park ticket included?", "No. It is paid separately on Perito Moreno tours."],
        ["Is there an age limit for walking on the ice?", "Yes. Minitrekking: 8 to 65. Minitrekking 2: 12 to 60. Big Ice: 18 to 50."],
        ["Do I need a transfer?", "Many tours are sold with or without one. If you are not renting a car, choose the option with transfer."],
      ],
    }),
  }),

  "el-chalten": con({
    pt: (d) => ({
      h1: "El Chaltén saindo de El Calafate", kind: "El Chaltén", title: "El Chaltén saindo de El Calafate: preço e reserva",
      desc: `Bate-volta guiado a El Chaltén, a capital argentina do trekking, saindo de El Calafate: com ou sem almoço, a partir de ${d.min} por adulto.`,
      lead: `Um dia inteiro na capital argentina do trekking, com transporte desde El Calafate e guia, a partir de ${d.min} por adulto.`,
      pick: [["el-chalten-full-day-saida-de-el-calafate", "El Chaltén Full Day: transporte desde El Calafate e guia. Você escolhe com ou sem almoço, e há tarifa para crianças de 3 a 12 anos."]],
      faq: [
        ["Dá para conhecer El Chaltén em um dia?", "Sim. O passeio de dia inteiro sai de El Calafate com transporte e guia. Para fazer as trilhas mais longas, o ideal é dormir em El Chaltén."],
        ["Quanto custa?", `De ${d.min} a ${d.max} por adulto, conforme inclua ou não o almoço. Crianças de 3 a 12 anos têm tarifa própria, na tabela acima.`],
        ["O que não está incluído?", "O almoço na opção sem almoço, as entradas e os gastos que não aparecem na lista de incluídos."],
      ],
      posts: ["el-chalten-saindo-de-el-calafate", "trilhas-em-el-chalten", "o-que-fazer-em-el-calafate", "torres-del-paine-saindo-de-el-calafate"],
    }),
    es: () => ({
      h1: "El Chaltén desde El Calafate", kind: "El Chaltén", title: "El Chaltén desde El Calafate: precio y reserva",
      desc: "Excursión guiada de día completo a El Chaltén, la capital argentina del trekking, con transporte desde El Calafate, con o sin almuerzo.",
      lead: "Un día completo en la capital argentina del trekking, con transporte desde El Calafate y guía.",
      pick: [["el-chalten-full-day-saida-de-el-calafate", "El Chaltén Full Day: transporte desde El Calafate y guía, con o sin almuerzo y tarifa para chicos de 3 a 12 años."]],
      faq: [
        ["¿Se puede conocer El Chaltén en un día?", "Sí. La excursión de día completo sale de El Calafate con transporte y guía. Para los senderos más largos conviene dormir en El Chaltén."],
        ["¿Qué no está incluido?", "El almuerzo en la opción sin almuerzo, las entradas y los gastos no indicados."],
      ],
    }),
    en: () => ({
      h1: "El Chaltén from El Calafate", kind: "El Chaltén", title: "El Chaltén from El Calafate: price and booking",
      desc: "Guided full-day tour to El Chaltén, Argentina's trekking capital, with transport from El Calafate, with or without lunch. Book online.",
      lead: "A full day in Argentina's trekking capital, with transport from El Calafate and a guide.",
      pick: [["el-chalten-full-day-saida-de-el-calafate", "El Chaltén Full Day: transport from El Calafate and guide, with or without lunch, and a child price for ages 3 to 12."]],
      faq: [
        ["Can I see El Chaltén in one day?", "Yes. The full-day tour leaves from El Calafate with transport and guide. For the longer trails, it is better to stay overnight."],
        ["What is not included?", "Lunch on the option without lunch, entrance fees and expenses not listed."],
      ],
    }),
  }),

  "puerto-iguazu": con({
    pt: (d) => ({
      h1: "Passeios em Puerto Iguazú", kind: "passeios em Puerto Iguazú", title: "Passeios em Puerto Iguazú: Cataratas e preços",
      desc: `Cataratas do lado argentino com ou sem Gran Aventura, Ruínas de San Ignacio, Minas de Wanda e Três Fronteiras: passeios a partir de ${d.min}.`,
      lead: `As Cataratas do lado argentino e o melhor de Misiones: ${d.n} passeios saindo de Puerto Iguazú, a partir de ${d.min} por pessoa.`,
      pick: [
        ["cataratas-iguacu-lado-argentino-gran-aventura", "Cataratas, lado argentino: em grupo ou em carro privativo para até 4 pessoas, com ou sem a navegação Gran Aventura."],
        ["ruinas-de-san-ignacio-e-minas-de-wanda-puerto-iguazu", "San Ignacio e Wanda: as ruínas jesuíticas e as minas de pedras semipreciosas no mesmo dia."],
        ["minas-de-wanda-saida-de-puerto-iguazu", "Minas de Wanda: somente as minas, para quem tem menos tempo."],
        ["city-tour-e-marco-das-tres-fronteiras-puerto-iguazu", "City Tour e Três Fronteiras: a cidade e a vista dos rios Paraná e Iguaçu."],
      ],
      faq: [
        ["Os ingressos estão incluídos?", "Não. O ingresso do Parque Nacional Iguazú, das ruínas e das minas é pago à parte."],
        ["O que é a Gran Aventura?", "É o passeio de barco nas Cataratas do lado argentino. Você pode reservar a visita ao parque com ou sem ele."],
        ["Estou em Foz do Iguaçu. Posso fazer o lado argentino?", "Sim. Há uma opção com saída de Foz do Iguaçu, na página de passeios de Foz. Os preços desta página são com saída de Puerto Iguazú."],
        ["O carro privativo é por pessoa?", "Não. É o total do veículo, para até 4 pessoas. Se escolher a Gran Aventura, ela é cobrada por pessoa."],
      ],
      posts: ["cataratas-lado-argentino-ou-brasileiro", "buenos-aires-e-cataratas-do-iguacu"],
    }),
    es: () => ({
      h1: "Excursiones en Puerto Iguazú", kind: "excursiones en Puerto Iguazú", title: "Excursiones en Puerto Iguazú: Cataratas y precios",
      desc: "Cataratas del lado argentino con o sin Gran Aventura, Ruinas de San Ignacio, Minas de Wanda y Tres Fronteras, con salida desde Puerto Iguazú.",
      lead: "Las Cataratas del lado argentino y lo mejor de Misiones, en excursión regular o privada.",
      pick: [
        ["cataratas-iguacu-lado-argentino-gran-aventura", "Cataratas, lado argentino: regular o en auto privado para hasta 4 personas, con o sin Gran Aventura."],
        ["ruinas-de-san-ignacio-e-minas-de-wanda-puerto-iguazu", "San Ignacio y Wanda: las ruinas jesuíticas y las minas de piedras semipreciosas."],
        ["minas-de-wanda-saida-de-puerto-iguazu", "Minas de Wanda: solo las minas, para quien tiene menos tiempo."],
        ["city-tour-e-marco-das-tres-fronteiras-puerto-iguazu", "City Tour y Tres Fronteras: la ciudad y la vista de los ríos Paraná e Iguazú."],
      ],
      faq: [
        ["¿Las entradas están incluidas?", "No. La entrada al Parque Nacional Iguazú, a las ruinas y a las minas se paga aparte."],
        ["¿Qué es la Gran Aventura?", "Es la navegación en las Cataratas del lado argentino. Podés reservar la visita con o sin ella."],
        ["¿El auto privado es por persona?", "No. Es el total del vehículo, para hasta 4 personas. La Gran Aventura se cobra por persona."],
      ],
    }),
    en: () => ({
      h1: "Tours in Puerto Iguazú", kind: "tours in Puerto Iguazú", title: "Puerto Iguazú tours: Iguazú Falls and prices",
      desc: "Argentine side of Iguazú Falls with or without Gran Aventura, San Ignacio ruins, Wanda mines and Three Borders, departing from Puerto Iguazú.",
      lead: "The Argentine side of the falls and the best of Misiones, on shared or private tours.",
      pick: [
        ["cataratas-iguacu-lado-argentino-gran-aventura", "Iguazú Falls, Argentine side: shared or by private car for up to 4 people, with or without the Gran Aventura boat ride."],
        ["ruinas-de-san-ignacio-e-minas-de-wanda-puerto-iguazu", "San Ignacio and Wanda: the Jesuit ruins and the gemstone mines."],
        ["minas-de-wanda-saida-de-puerto-iguazu", "Wanda Mines: just the mines, if you have less time."],
        ["city-tour-e-marco-das-tres-fronteiras-puerto-iguazu", "City Tour and Three Borders: the town and the view over the Paraná and Iguazú rivers."],
      ],
      faq: [
        ["Are entrance tickets included?", "No. Tickets for Iguazú National Park, the ruins and the mines are paid separately."],
        ["What is Gran Aventura?", "It is the boat ride at the Argentine side of the falls. You can book the visit with or without it."],
        ["Is the private car priced per person?", "No. It is the total for the vehicle, for up to 4 people. Gran Aventura is charged per person."],
      ],
    }),
  }),

  "foz-do-iguacu": con({
    pt: (d) => ({
      h1: "Passeios em Foz do Iguaçu", kind: "passeios em Foz do Iguaçu", title: "Passeios em Foz do Iguaçu: Cataratas e preços",
      desc: `Cataratas do lado brasileiro e do lado argentino, Gran Aventura e Parque das Aves: passeios saindo de Foz do Iguaçu a partir de ${d.min} por pessoa.`,
      lead: `Os dois lados das Cataratas e o Parque das Aves, com transporte saindo de Foz do Iguaçu, a partir de ${d.min} por pessoa.`,
      pick: [
        ["cataratas-brasileiras-com-ou-sem-parque-das-aves-desde-foz", "Cataratas brasileiras: vista ampla das quedas, trilhas e mirantes. Dá para somar o Parque das Aves no mesmo passeio."],
        ["cataratas-argentinas-gran-aventura-saida-foz", "Cataratas argentinas: cruza a fronteira até o Parque Nacional Iguazú, com ou sem a navegação Gran Aventura. Mínimo de 2 viajantes."],
        ["parque-das-aves-passeio-desde-foz-do-iguacu", "Parque das Aves: aves da Mata Atlântica, com transporte regular desde Foz."],
      ],
      faq: [
        ["Os ingressos estão incluídos?", "Não. Os preços são do transporte e do passeio; os ingressos dos parques são pagos à parte."],
        ["É melhor o lado brasileiro ou o argentino?", "Eles se completam. Do lado brasileiro a vista é panorâmica; do lado argentino você caminha mais perto das quedas e pode somar o barco. Se tiver dois dias, faça os dois."],
        ["Preciso de documento para o lado argentino?", "Sim. É uma travessia internacional: leve RG em bom estado ou passaporte válido."],
        ["Dá para fazer Cataratas e Parque das Aves no mesmo dia?", "Sim. Existe uma opção combinada com saída de Foz do Iguaçu."],
      ],
      posts: ["cataratas-lado-argentino-ou-brasileiro", "buenos-aires-e-cataratas-do-iguacu", "documentos-para-viajar-para-argentina"],
    }),
    es: () => ({
      h1: "Excursiones en Foz do Iguaçu", kind: "excursiones en Foz do Iguaçu", title: "Excursiones en Foz do Iguaçu: Cataratas y precios",
      desc: "Cataratas del lado brasileño y del lado argentino, Gran Aventura y Parque das Aves, con transporte desde Foz do Iguaçu y reserva online.",
      lead: "Los dos lados de las Cataratas y el Parque das Aves, con transporte desde Foz do Iguaçu.",
      pick: [
        ["cataratas-brasileiras-com-ou-sem-parque-das-aves-desde-foz", "Cataratas brasileñas: vista amplia de los saltos, senderos y miradores, con opción de sumar el Parque das Aves."],
        ["cataratas-argentinas-gran-aventura-saida-foz", "Cataratas argentinas: cruza la frontera al Parque Nacional Iguazú, con o sin Gran Aventura. Mínimo 2 viajeros."],
        ["parque-das-aves-passeio-desde-foz-do-iguacu", "Parque das Aves: aves de la Mata Atlántica, con transporte regular desde Foz."],
      ],
      faq: [
        ["¿Las entradas están incluidas?", "No. Las entradas a los parques se pagan aparte."],
        ["¿Conviene el lado brasileño o el argentino?", "Se complementan: el brasileño tiene la vista panorámica y en el argentino se camina más cerca de los saltos."],
        ["¿Necesito documento para cruzar?", "Sí. Es un cruce internacional: llevá un documento de viaje válido."],
      ],
    }),
    en: () => ({
      h1: "Tours in Foz do Iguaçu", kind: "tours in Foz do Iguaçu", title: "Foz do Iguaçu tours: the falls and prices",
      desc: "Brazilian and Argentine sides of the falls, the Gran Aventura boat ride and the Parque das Aves, with transport from Foz do Iguaçu.",
      lead: "Both sides of the falls and the bird park, with transport from Foz do Iguaçu.",
      pick: [
        ["cataratas-brasileiras-com-ou-sem-parque-das-aves-desde-foz", "Brazilian side: wide views of the falls, trails and viewpoints, with the option to add the Parque das Aves."],
        ["cataratas-argentinas-gran-aventura-saida-foz", "Argentine side: crosses the border to Iguazú National Park, with or without Gran Aventura. Minimum 2 travellers."],
        ["parque-das-aves-passeio-desde-foz-do-iguacu", "Parque das Aves: birds of the Atlantic Forest, with shared transport from Foz."],
      ],
      faq: [
        ["Are entrance tickets included?", "No. Park tickets are paid separately."],
        ["Which side is better, Brazilian or Argentine?", "They complement each other: the Brazilian side has the panoramic view, and on the Argentine side you walk closer to the falls."],
        ["Do I need a document to cross the border?", "Yes. It is an international crossing: bring a valid travel document and check whether you need a visa."],
      ],
    }),
  }),

  "chile-santiago": con({
    pt: (d) => ({
      h1: "Passeios em Santiago do Chile", kind: "passeios em Santiago do Chile", title: "Passeios em Santiago do Chile: preços e reserva",
      desc: `Vinícolas, Valparaíso, Cajón del Maipo, Portillo e city tour: ${d.n} passeios em Santiago do Chile a partir de ${d.min} por pessoa. Reserve online.`,
      lead: `Cordilheira, litoral e vinho: ${d.n} passeios saindo de Santiago, a partir de ${d.min} por pessoa, em grupo ou com veículo privativo.`,
      pick: [
        ["city-tour-santiago-do-chile-regular-e-privativo", "City Tour: a cidade de manhã ou à tarde. Há uma opção com teleférico, funicular e degustação."],
        ["valparaiso-vina-del-mar-e-renaca-passeio-desde-santiago", "Valparaíso e Viña del Mar: as casas coloridas e o litoral do Pacífico, cerca de 10 horas. O regular inclui Reñaca."],
        ["cajon-del-maipo-embalse-del-yeso-e-termas-de-colina", "Cajón del Maipo: Embalse El Yeso, termas de Colina ou os dois no mesmo dia."],
        ["laguna-del-inca-e-portillo-passeio-desde-santiago", "Portillo e Laguna del Inca: passeio panorâmico pelos Andes, com piquenique."],
        ["vina-concha-y-toro-degustacoes-e-experiencias-desde-santiago", "Concha y Toro: a vinícola com mais opções, da visita tradicional ao jantar Casillero del Diablo."],
        ["vina-undurraga-degustacao-desde-santiago", "Undurraga: uma vinícola histórica do Vale do Maipo, com traslado e degustação no regular."],
        ["vina-santa-rita-passeio-com-degustacao-desde-santiago", "Santa Rita: visita guiada e degustação, cerca de 5 horas."],
        ["isla-negra-pomaire-e-vinicolas-santiago", "Isla Negra e Pomaire: o litoral de Pablo Neruda, combinado com vinícola ou com a entrada da casa do poeta."],
        ["parque-safari-rancagua-saida-de-santiago", "Parque Safari: programa para famílias em Rancagua, com os safáris de felinos e herbívoros."],
      ],
      faq: [
        ["Quanto custam os passeios em Santiago?", `Em grupo, de ${d.min} a ${d.max} por pessoa. Nos privativos o preço é o total do veículo, conforme a quantidade de passageiros.`],
        ["Qual vinícola escolher perto de Santiago?", "Concha y Toro tem mais categorias, incluindo premium, sunset e jantar. Undurraga e Cousiño Macul são visitas tradicionais. Casas del Bosque fica no Vale de Casablanca."],
        ["Dá para ver neve no Cajón del Maipo ou em Portillo?", "Depende da época e do clima, que também podem mudar o acesso às estradas de montanha. Os dois são passeios panorâmicos, sem aula nem equipamento de esqui."],
        ["Preciso reservar com antecedência?", "Sim, principalmente os privativos: vários pedem pelo menos 48 horas."],
      ],
      posts: ["o-que-fazer-em-santiago-do-chile", "vinicolas-perto-de-santiago", "valparaiso-e-vina-del-mar-bate-volta", "cajon-del-maipo-embalse-el-yeso", "buenos-aires-ou-santiago-do-chile"],
    }),
    es: (d) => ({
      h1: "Excursiones en Santiago de Chile", kind: "excursiones en Santiago de Chile", title: "Excursiones en Santiago de Chile: precios y reserva",
      desc: `Viñas, Valparaíso, Cajón del Maipo, Portillo y city tour: ${d.n} excursiones desde Santiago de Chile, regulares o privadas, con reserva online.`,
      lead: "Cordillera, costa y vino: excursiones desde Santiago, compartidas o con vehículo privado.",
      pick: [
        ["city-tour-santiago-do-chile-regular-e-privativo", "City Tour: la ciudad de mañana o de tarde, con una opción de teleférico, funicular y degustaciones."],
        ["valparaiso-vina-del-mar-e-renaca-passeio-desde-santiago", "Valparaíso y Viña del Mar: casas de colores y costa del Pacífico, unas 10 horas. La regular incluye Reñaca."],
        ["cajon-del-maipo-embalse-del-yeso-e-termas-de-colina", "Cajón del Maipo: Embalse El Yeso, termas de Colina o los dos."],
        ["laguna-del-inca-e-portillo-passeio-desde-santiago", "Portillo y Laguna del Inca: recorrido panorámico por los Andes, con picnic."],
        ["vina-concha-y-toro-degustacoes-e-experiencias-desde-santiago", "Concha y Toro: la viña con más opciones, de la visita tradicional a la cena Casillero del Diablo."],
        ["isla-negra-pomaire-e-vinicolas-santiago", "Isla Negra y Pomaire: la costa de Pablo Neruda, combinada con una viña o con la casa del poeta."],
        ["parque-safari-rancagua-saida-de-santiago", "Parque Safari: plan familiar en Rancagua, con safaris de felinos y herbívoros."],
      ],
      faq: [
        ["¿Qué viña elegir cerca de Santiago?", "Concha y Toro tiene más categorías, con premium, sunset y cena. Undurraga y Cousiño Macul son visitas tradicionales. Casas del Bosque está en el Valle de Casablanca."],
        ["¿Cómo se cobran las privadas?", "El precio es el total del vehículo, según la cantidad de pasajeros. Las regulares se cobran por persona."],
        ["¿Hay que reservar con anticipación?", "Sí, sobre todo las privadas: varias piden al menos 48 horas."],
      ],
    }),
    en: (d) => ({
      h1: "Tours in Santiago, Chile", kind: "tours in Santiago, Chile", title: "Santiago, Chile tours: prices and online booking",
      desc: `Wineries, Valparaíso, Cajón del Maipo, Portillo and a city tour: ${d.n} tours from Santiago, Chile, shared or private, with online booking.`,
      lead: "Mountains, coast and wine: tours from Santiago, shared or with a private vehicle.",
      pick: [
        ["city-tour-santiago-do-chile-regular-e-privativo", "City Tour: morning or afternoon, with an option that adds the cable car, funicular and tastings."],
        ["valparaiso-vina-del-mar-e-renaca-passeio-desde-santiago", "Valparaíso and Viña del Mar: colourful houses and the Pacific coast, about 10 hours. The shared tour includes Reñaca."],
        ["cajon-del-maipo-embalse-del-yeso-e-termas-de-colina", "Cajón del Maipo: El Yeso Reservoir, Colina hot springs or both."],
        ["laguna-del-inca-e-portillo-passeio-desde-santiago", "Portillo and Laguna del Inca: a scenic tour of the Andes, with picnic."],
        ["vina-concha-y-toro-degustacoes-e-experiencias-desde-santiago", "Concha y Toro: the winery with the most options, from the traditional visit to the Casillero del Diablo dinner."],
        ["isla-negra-pomaire-e-vinicolas-santiago", "Isla Negra and Pomaire: Pablo Neruda's coast, combined with a winery or the poet's house."],
        ["parque-safari-rancagua-saida-de-santiago", "Parque Safari: a family day in Rancagua, with big cat and herbivore safaris."],
      ],
      faq: [
        ["Which winery near Santiago should I choose?", "Concha y Toro has the most categories, including premium, sunset and dinner. Undurraga and Cousiño Macul are traditional visits. Casas del Bosque is in the Casablanca Valley."],
        ["How are private tours priced?", "The price is the total per vehicle, depending on the number of passengers. Shared tours are charged per person."],
        ["Do I need to book in advance?", "Yes, especially private tours: several require at least 48 hours."],
      ],
    }),
  }),

  "rio-de-janeiro": con({
    pt: (d) => ({
      h1: "Passeios no Rio de Janeiro", kind: "passeios no Rio de Janeiro", title: "Passeios no Rio de Janeiro: preços e reserva",
      desc: `Cristo Redentor, Pão de Açúcar, Búzios, Angra, Arraial do Cabo e Petrópolis: passeios no Rio de Janeiro a partir de ${d.min}. Reserve com Pix.`,
      lead: `Cristo Redentor, praias e bate-voltas de barco: passeios e pacotes no Rio de Janeiro, a partir de ${d.min} por pessoa.`,
      pick: [
        ["um-dia-no-rio-cristo-redentor-pao-de-acucar-e-almoco", "Um Dia no Rio: Cristo Redentor e Pão de Açúcar com ingressos, transporte, guia e almoço buffet. O mais completo para um único dia."],
        ["cristo-redentor-e-city-tour-com-ou-sem-almoco", "Cristo Redentor e City Tour: cerca de 4 horas, com ou sem almoço."],
        ["angra-dos-reis-e-ilha-grande-barco-e-almoco-desde-rio", "Angra dos Reis e Ilha Grande: barco com quatro paradas e almoço. Sai a partir das 7h e volta por volta das 21h."],
        ["arraial-do-cabo-passeio-de-barco-com-almoco-desde-rio", "Arraial do Cabo: barco com três paradas para banho e almoço."],
        ["buzios-passeio-de-barco-e-almoco-desde-rio-de-janeiro", "Búzios: barco pelas praias e ilhas, com almoço. Saídas diárias."],
        ["petropolis-imperial-com-ou-sem-cervejaria-bohemia", "Petrópolis Imperial: Museu Imperial e almoço, com opção da Cervejaria Bohemia. De terça a domingo."],
        ["pedra-do-telegrafo-trilha-e-praias-selvagens-do-rio", "Pedra do Telégrafo: trilha de nível médio, cerca de 1.500 metros, com guia e praias selvagens."],
        ["rio-samba-bus-city-tour-panoramico-hop-on-hop-off", "Rio Samba Bus: ônibus panorâmico para subir e descer durante um dia, com audioguia em português."],
        ["pacote-rio-de-janeiro-classico", "Pacote Clássico: traslados de chegada e saída, Samba Bus e passeio a Angra e Ilha Grande."],
      ],
      faq: [
        ["Quanto custam os passeios no Rio de Janeiro?", `Os preços vão de ${d.min} a ${d.max} por pessoa; os mais altos são os pacotes, que juntam traslados e vários passeios.`],
        ["O ingresso do Cristo Redentor está incluído?", "No passeio Um Dia no Rio, sim, junto com o Pão de Açúcar. No Samba Bus, não: os ingressos das atrações são pagos à parte."],
        ["Búzios, Angra ou Arraial do Cabo?", "Os três têm transporte desde o Rio, barco e almoço. Em Arraial o destaque é a água cristalina para banho; em Angra, as ilhas da Costa Verde; em Búzios, as praias e ilhas do balneário."],
        ["As bebidas estão incluídas nos almoços?", "Não. Bebidas e gastos pessoais são pagos à parte."],
      ],
    }),
    es: () => ({
      h1: "Excursiones en Río de Janeiro", kind: "excursiones en Río de Janeiro", title: "Excursiones en Río de Janeiro: precios y reserva",
      desc: "Cristo Redentor, Pan de Azúcar, Búzios, Angra, Arraial do Cabo y Petrópolis: excursiones y paquetes en Río de Janeiro con reserva online.",
      lead: "Cristo Redentor, playas y paseos en barco: excursiones y paquetes en Río de Janeiro.",
      pick: [
        ["um-dia-no-rio-cristo-redentor-pao-de-acucar-e-almoco", "Un Día en Río: Cristo Redentor y Pan de Azúcar con entradas, transporte, guía y almuerzo buffet."],
        ["cristo-redentor-e-city-tour-com-ou-sem-almoco", "Cristo Redentor y City Tour: unas 4 horas, con o sin almuerzo."],
        ["angra-dos-reis-e-ilha-grande-barco-e-almoco-desde-rio", "Angra dos Reis e Ilha Grande: barco con cuatro paradas y almuerzo."],
        ["arraial-do-cabo-passeio-de-barco-com-almoco-desde-rio", "Arraial do Cabo: barco con tres paradas para bañarse y almuerzo."],
        ["buzios-passeio-de-barco-e-almoco-desde-rio-de-janeiro", "Búzios: barco por playas e islas, con almuerzo. Salidas diarias."],
        ["petropolis-imperial-com-ou-sem-cervejaria-bohemia", "Petrópolis Imperial: Museo Imperial y almuerzo, con opción de la Cervecería Bohemia."],
        ["rio-samba-bus-city-tour-panoramico-hop-on-hop-off", "Rio Samba Bus: bus panorámico para subir y bajar durante un día, con audioguía en español."],
      ],
      faq: [
        ["¿La entrada al Cristo Redentor está incluida?", "En la excursión Un Día en Río, sí, junto con el Pan de Azúcar. En el Samba Bus las entradas se pagan aparte."],
        ["¿Búzios, Angra o Arraial do Cabo?", "Los tres tienen transporte desde Río, barco y almuerzo. Arraial se destaca por el agua cristalina; Angra, por las islas de la Costa Verde; Búzios, por sus playas."],
        ["¿Las bebidas están incluidas?", "No. Las bebidas y los gastos personales se pagan aparte."],
      ],
    }),
    en: () => ({
      h1: "Tours in Rio de Janeiro", kind: "tours in Rio de Janeiro", title: "Rio de Janeiro tours: prices and online booking",
      desc: "Christ the Redeemer, Sugarloaf, Búzios, Angra, Arraial do Cabo and Petrópolis: Rio de Janeiro tours and packages with online booking.",
      lead: "Christ the Redeemer, beaches and boat trips: tours and packages in Rio de Janeiro.",
      pick: [
        ["um-dia-no-rio-cristo-redentor-pao-de-acucar-e-almoco", "One Day in Rio: Christ the Redeemer and Sugarloaf with tickets, transport, guide and buffet lunch."],
        ["cristo-redentor-e-city-tour-com-ou-sem-almoco", "Christ the Redeemer and City Tour: about 4 hours, with or without lunch."],
        ["angra-dos-reis-e-ilha-grande-barco-e-almoco-desde-rio", "Angra dos Reis and Ilha Grande: a boat trip with four stops and lunch."],
        ["arraial-do-cabo-passeio-de-barco-com-almoco-desde-rio", "Arraial do Cabo: a boat trip with three swimming stops and lunch."],
        ["buzios-passeio-de-barco-e-almoco-desde-rio-de-janeiro", "Búzios: a boat trip around beaches and islands, with lunch. Daily departures."],
        ["petropolis-imperial-com-ou-sem-cervejaria-bohemia", "Imperial Petrópolis: Imperial Museum and lunch, with an optional visit to the Bohemia Brewery."],
        ["rio-samba-bus-city-tour-panoramico-hop-on-hop-off", "Rio Samba Bus: a one-day hop-on hop-off bus with an audio guide in English."],
      ],
      faq: [
        ["Is the Christ the Redeemer ticket included?", "On the One Day in Rio tour, yes, along with Sugarloaf. On the Samba Bus, attraction tickets are extra."],
        ["Búzios, Angra or Arraial do Cabo?", "All three include transport from Rio, a boat trip and lunch. Arraial is known for its clear water, Angra for the islands of the Costa Verde, and Búzios for its beaches."],
        ["Are drinks included with lunch?", "No. Drinks and personal expenses are extra."],
      ],
    }),
  }),

  montevideu: con({
    pt: () => ({
      h1: "Montevidéu saindo de Buenos Aires", kind: "passeios em Montevidéu", title: "Montevidéu saindo de Buenos Aires: passeios e preços",
      desc: "Bate-volta a Montevidéu com ferry de ida e volta: city tour com almoço, compras, estádios, vinícola ou tempo livre. Veja preços e reserve online.",
      lead: "Bate-voltas com ferry desde Buenos Aires e passeios para quem já está no Uruguai: compare o que cada opção inclui.",
      pick: [
        ["montevideu-city-tour-com-almoco-desde-buenos-aires", "City Tour com almoço: a opção mais completa para conhecer a cidade. Ferry, almoço de três pratos, city tour e shopping."],
        ["montevideu-historico-day-tour-desde-buenos-aires", "Montevidéu Histórico: ferry e traslado ao centro, com tempo livre na Ciudad Vieja e no Mercado del Puerto."],
        ["explora-pocitos-day-tour-montevideu-desde-buenos-aires", "Explora Pocitos: ferry e tempo livre na praia e na rambla."],
        ["montevideu-shopping-day-compras-e-almoco-desde-buenos-aires", "Shopping Day: compras com cupons de desconto e almoço buffet."],
        ["montevideu-e-estadio-centenario-day-tour-desde-buenos-aires", "Estádio Centenario: city tour, almoço e entrada ao estádio e ao Museu do Futebol. De segunda a sábado."],
        ["montevideu-e-gran-parque-central-day-tour-desde-buenos-aires", "Gran Parque Central: visita guiada ao estádio do Nacional, às sextas-feiras."],
        ["montevideu-e-bodega-santa-rosa-day-tour-desde-buenos-aires", "Bodega Santa Rosa: degustação e almoço de três passos na vinícola, de quarta a sexta."],
        ["city-tour-montevideu", "City Tour Montevidéu: para quem já está na cidade. Dura 3 horas e 30 minutos e sai da Plaza Independencia; não inclui ferry."],
        ["punta-del-este-passeio-desde-montevideu", "Punta del Este: excursão regular com saída de Montevidéu, sem o ferry."],
      ],
      faq: [
        ["Dá para conhecer Montevidéu em um dia saindo de Buenos Aires?", "Sim. Os day tours incluem o ferry de ida e volta. É um dia longo, por isso vale escolher um roteiro com traslado ou city tour."],
        ["O ferry está incluído?", "Nos passeios “desde Buenos Aires”, sim. No City Tour Montevidéu e em Punta del Este, não: eles saem de Montevidéu."],
        ["Preciso de documento?", "Sim. É uma viagem internacional: leve RG em bom estado ou passaporte válido."],
        ["Montevidéu ou Colonia?", "Colonia é menor, histórica e fica mais perto: o passeio é mais tranquilo e mais barato. Montevidéu é a capital, com praia urbana, estádios, compras e gastronomia."],
      ],
      posts: ["bate-volta-montevideu-saindo-de-buenos-aires", "buenos-aires-ou-montevideu", "bate-volta-colonia-del-sacramento-vale-a-pena", "documentos-para-viajar-para-argentina"],
    }),
    es: () => ({
      h1: "Montevideo desde Buenos Aires", kind: "excursiones en Montevideo", title: "Montevideo desde Buenos Aires: excursiones y precios",
      desc: "Montevideo en el día con barco de ida y vuelta: city tour con almuerzo, compras, estadios, bodega o tiempo libre. Precios y reserva online.",
      lead: "Excursiones en el día con barco desde Buenos Aires y paseos para quien ya está en Uruguay.",
      pick: [
        ["montevideu-city-tour-com-almoco-desde-buenos-aires", "City Tour con almuerzo: la opción más completa. Barco, almuerzo de tres platos, city tour y shopping."],
        ["montevideu-historico-day-tour-desde-buenos-aires", "Montevideo Histórico: barco y traslado al centro, con tiempo libre en la Ciudad Vieja."],
        ["explora-pocitos-day-tour-montevideu-desde-buenos-aires", "Explorá Pocitos: barco y tiempo libre en la playa y la rambla."],
        ["montevideu-e-estadio-centenario-day-tour-desde-buenos-aires", "Estadio Centenario: city tour, almuerzo y entrada al estadio y al Museo del Fútbol. De lunes a sábado."],
        ["montevideu-e-bodega-santa-rosa-day-tour-desde-buenos-aires", "Bodega Santa Rosa: degustación y almuerzo de tres pasos, de miércoles a viernes."],
        ["city-tour-montevideu", "City Tour Montevideo: para quien ya está en la ciudad. Tres horas y media, sin barco."],
        ["punta-del-este-passeio-desde-montevideu", "Punta del Este: excursión regular con salida desde Montevideo, sin barco."],
      ],
      faq: [
        ["¿Se puede conocer Montevideo en un día?", "Sí. Las excursiones desde Buenos Aires incluyen el barco de ida y vuelta."],
        ["¿El barco está incluido?", "En las que dicen “desde Buenos Aires”, sí. El City Tour Montevideo y Punta del Este salen de Montevideo y no lo incluyen."],
        ["¿Necesito documento?", "Sí. Es un viaje internacional: llevá un documento válido para entrar a Uruguay y volver a la Argentina."],
      ],
    }),
    en: () => ({
      h1: "Montevideo from Buenos Aires", kind: "tours in Montevideo", title: "Montevideo from Buenos Aires: tours and prices",
      desc: "Montevideo day trips with round-trip ferry: city tour with lunch, shopping, stadiums, winery or free time. See prices and book online.",
      lead: "Day trips by ferry from Buenos Aires, plus tours for travellers already in Uruguay.",
      pick: [
        ["montevideu-city-tour-com-almoco-desde-buenos-aires", "City Tour with lunch: the most complete option. Ferry, three-course lunch, city tour and shopping centre."],
        ["montevideu-historico-day-tour-desde-buenos-aires", "Historic Montevideo: ferry and transfer to the centre, with free time in the Old City."],
        ["explora-pocitos-day-tour-montevideu-desde-buenos-aires", "Explore Pocitos: ferry and free time at the beach and waterfront."],
        ["montevideu-e-estadio-centenario-day-tour-desde-buenos-aires", "Centenario Stadium: city tour, lunch and tickets to the stadium and Football Museum. Monday to Saturday."],
        ["montevideu-e-bodega-santa-rosa-day-tour-desde-buenos-aires", "Santa Rosa Winery: tasting and three-course lunch, Wednesday to Friday."],
        ["city-tour-montevideu", "Montevideo City Tour: for travellers already in the city. Three and a half hours, no ferry."],
        ["punta-del-este-passeio-desde-montevideu", "Punta del Este: a shared tour departing from Montevideo, no ferry."],
      ],
      faq: [
        ["Can I visit Montevideo in one day?", "Yes. The trips from Buenos Aires include the round-trip ferry."],
        ["Is the ferry included?", "On tours “from Buenos Aires”, yes. The Montevideo City Tour and Punta del Este depart from Montevideo and do not include it."],
        ["What documents do I need?", "This is an international trip: bring a travel document valid for entering Uruguay and returning to Argentina."],
      ],
    }),
  }),
};
