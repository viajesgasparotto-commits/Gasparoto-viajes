/* Capa de conversión — sin dependencias. Configuración en window.__GV (la inyecta functions/lib/brand.js). */
(function () {
  "use strict";
  var G = window.__GV || {};
  var doc = document;
  var LOC = G.lang === "es" ? "es-AR" : G.lang === "en" ? "en-US" : "pt-BR"; // fechas y montos según el idioma de la página
  var L = G.lang === "es"
    ? { psKick: "Pago seguro con Pix", psWaitD: "Esperando tu pago… la confirmación aparece acá, sola.", psLoad: "Generando tu código Pix…", psTitle: "Solo falta el Pix", psM1: "Tocá **Copiar código Pix**.", psM2: "Abrí la app de tu banco, entrá en **Pix → Pix Copia e Cola** y pegá el código.", psM3: "Volvé acá: la confirmación aparece **sola**, al instante.", psD1: "Abrí la app de tu banco en el celular y entrá en **Pix → Pagar con QR Code**.", psD2: "Apuntá la cámara al **código QR** y confirmá el pago.", psD3: "Listo: la confirmación aparece **acá, sola**.", psQrTip: "Escaneá con la app de tu banco", psQrShow: "¿Vas a pagar con otro celular? Mostrar el QR", psQrHide: "Ocultar el QR", psPayee: "En la app del banco, el destinatario figura como **{p}**: es la empresa que recibe los pagos de {b}.", psWait: "Esperando tu pago… podés ir a la app del banco y volver.", psCopiedWait: "Código copiado. Ahora abrí la app de tu banco → Pix Copia e Cola.", psValid: "Código válido por {t} · tu lugar queda guardado", psHelp: "¿Necesitás ayuda? Escribinos por WhatsApp", psPaidT: "¡Pago confirmado!", psPaidB: "Tu reserva n.º {id} está confirmada. Guardá el voucher: es tu comprobante.", psClose: "Cerrar", psOverT: "El código Pix venció", psOverB: "Liberamos el lugar. Si todavía querés, reservás de nuevo en segundos.", psAgain: "Reservar de nuevo", psErrT: "No pudimos generar el Pix", psErrB: "Tu lugar sigue guardado. Probá de nuevo o escribinos por WhatsApp.", psRetry: "Probar de nuevo", psWaBtn: "Escribir por WhatsApp", voucher: "Descargar voucher", sentTitle: "Tu consulta está lista", sentBody: "Abrimos WhatsApp con los datos de tu reserva. Solo falta enviar el mensaje.", okTitle: "Recibimos tu consulta", okBody: "Te respondemos a la brevedad por WhatsApp.", nameBad: "Escribí tu nombre para continuar.", phoneBad: "Ingresá un WhatsApp válido, con código de área.", paxBad: "Indicá entre {a} y {b} personas.", dateBad: "Elegí una fecha del calendario.", left: "Quedan {n} lugares ese día.", leftOne: "Queda 1 lugar ese día.", noDays: "No hay fechas disponibles por ahora. Escribinos y lo vemos.", calErr: "No pudimos cargar la disponibilidad. Probá de nuevo.", name: "Nombre", phone: "WhatsApp", date: "Fecha", pax: "Personas", notes: "Comentarios", hello: "Hola, quiero reservar", bkTitle: "Reserva pendiente", bkBody: "Te guardamos el lugar. Para confirmarla escribinos por WhatsApp antes de que termine el tiempo.", bkRef: "Reserva #{id} · {date} · {n} personas", bkTotal: " · Total {total}", bkHold: "Lugar guardado por {t}", bkNote: "Si no se confirma a tiempo, el lugar se libera para otros viajeros.", bkOver: "Se terminó el tiempo", bkOverNote: "El lugar se liberó. Si todavía hay disponibilidad, podés volver a reservar.", bkRelease: "Cancelar esta reserva", bkRelTitle: "Reserva cancelada", bkRelBody: "Liberamos tu lugar. Cuando quieras, podés elegir otra fecha.", bkRelErr: "No pudimos cancelar la reserva. Revisá tu conexión y probá de nuevo.", bkWa: "*Reserva #{id}* · {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nHola, quiero confirmarla.", bkFull: "Ese día ya no tiene lugar para esa cantidad de personas. Elegí otra fecha o menos personas.", bkGone: "Esa fecha ya no está disponible. Elegí otra.", bkLimit: "Ya tenés reservas pendientes. Confirmalas o cancelalas antes de hacer otra.", bkRate: "Demasiados intentos. Probá de nuevo en unos minutos.", bkErr: "No pudimos crear la reserva. Probá de nuevo o escribinos por WhatsApp.", bkSending: "Reservando…", payPix: "Pagar con Pix", bkBodyPay: "Te guardamos el lugar. Pagá con Pix para confirmarla ahora, o escribinos por WhatsApp.", payTitle: "Pagá con Pix", payScan: "Escaneá el QR con la app de tu banco o copiá el código Pix.", payCopy: "Copiar código Pix", payCopied: "¡Código copiado!", payWait: "Esperando el pago… se confirma solo, no cierres esta página.", payBusy: "Generando código…", payErr: "No pudimos generar el código Pix. Probá de nuevo o escribinos por WhatsApp.", paidTitle: "¡Pago recibido!", paidBody: "Tu reserva está confirmada. Nos ponemos en contacto por WhatsApp con los detalles.", paidWa: "\u{2705} *Pago recibido · Reserva #{id}*\n\u{1F4E6} {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nHola, ya pagué la reserva.", person: "persona", people: "personas", adultOne: "adulto", adultMany: "adultos", childOne: "niño", childMany: "niños", sumTotal: "Total", sumPickDate: "Elegí una fecha", sumNote: "Todavía no se cobra nada: primero guardamos tu lugar.", sumNotePix: "Todavía no se cobra nada. Después pagás con Pix el monto exacto de arriba.", legalMp: "Tu lugar queda guardado unos minutos. No se cobra nada en este paso: después pagás con Mercado Pago (tarjeta o dinero en cuenta).", sumNoteMp: "Todavía no se cobra nada. Después pagás con Mercado Pago (tarjeta o dinero en cuenta) el monto exacto de arriba.", trSaved: "Lugar guardado", trPay: "Pago con Pix", trPayMp: "Pago con Mercado Pago", trWa: "Confirmar por WhatsApp", trDone: "Reserva confirmada", icsBtn: "Agregar a mi calendario", payAmount: "Total a pagar: {t}", dPkg: "Paquete", dDate: "Fecha", dPax: "Personas", dTotal: "Total", dRef: "Referencia", sumHold: "Guardamos tu lugar {n} minutos después de reservar.", nextPix: "Pagá con Pix ahora para confirmar tu lugar.", nextWa: "Confirmalo por WhatsApp antes de que venza el plazo para asegurar tu lugar.", nextPaid: "Listo: te escribimos por WhatsApp con los detalles del viaje.", fullLeft: "Ese día quedan {n} lugares. Bajá la cantidad de personas o elegí otra fecha.", fullNo: "Ese día ya no tiene lugar. Elegí otra fecha.", rcNoDate: "A coordinar", rcPax1: "1 persona", rcPaxN: "{n} personas", timeBad: "Elegí un horario para continuar.", timeFull: "Sin lugar", timeLeft: "Quedan {n} lugares a las {t}", timeLeftOne: "Queda 1 lugar a las {t}", timeGone: "Ese horario ya no está disponible. Elegí otro.", fullTimeLeft: "A las {t} quedan {n} lugares. Bajá la cantidad de personas o elegí otro horario.", fullTimeNo: "A las {t} ya no hay lugar. Elegí otro horario.", dTime: "Horario", slotLeft: "Quedan {n}", slotLeftOne: "Queda 1", slotShort: "Solo {n}", timeAdj: "Ajustamos a {n} personas: es lo que queda a las {t}.", timeAdjOne: "Ajustamos a 1 persona: es lo que queda a las {t}.", timeAria: "{t}, {s}", timeHint: "Elegí un horario para continuar.", opt: "Opción", itDay: "Día {n}", itPickDay: "Día", itRec: "Recomendado", itFree: "Te sugerimos estas fechas. Podés cambiar la de cada servicio.", itChange: "Elegir fecha y horario", itChange2: "Elegir fecha", itModal: "¿Qué día querés hacer {s}?", itRange: "Podés elegir entre el {a} y el {b}.", itTimeQ: "Elegí el horario", itOk: "Confirmar", itClose: "Cerrar", itPickTime: "Horario", itNo: "sin lugar", itLeft: "quedan {n}", itLoading: "Cargando el itinerario…", itTime: "Elegí el horario de {t}.", itFull: "{t} ya no tiene lugar el {d}. Elegí otra fecha de inicio u otro día.", itGen: "Revisá el itinerario: falta elegir un día u horario.", bdDisc: "Descuento del paquete ({p}%)", bdPer: "Precio por persona", dItin: "Itinerario", waItin: "\u{1F5D3} Itinerario:", waTotal: "\u{1F4B0} Total {t}", sumStart: "Inicio: {d}", payMp: "Pagar {t} con Mercado Pago", bkBodyMp: "Te guardamos el lugar. Pagá con Mercado Pago para confirmarla ahora, o escribinos por WhatsApp.", nextMp: "Pagá con Mercado Pago ahora para confirmar tu lugar.", mpWait: "Abrimos Mercado Pago en otra pestaña. Cuando pagues, esta reserva se confirma sola: no cierres esta página.", mpErr: "No pudimos abrir Mercado Pago. Probá de nuevo o escribinos por WhatsApp.", mpBusy: "Abriendo Mercado Pago…" }
    : G.lang === "en"
    ? { psKick: "Secure Pix payment", psWaitD: "Waiting for your payment… the confirmation shows up here on its own.", psLoad: "Creating your Pix code…", psTitle: "Just the Pix left", psM1: "Tap **Copy Pix code**.", psM2: "Open your bank app, go to **Pix → Pix Copia e Cola** and paste the code.", psM3: "Come back here: the confirmation shows up **on its own**, right away.", psD1: "Open your bank app on your phone and go to **Pix → Pay with QR Code**.", psD2: "Point the camera at the **QR code** and confirm the payment.", psD3: "Done: the confirmation shows up **here, on its own**.", psQrTip: "Scan with your bank app", psQrShow: "Paying with another phone? Show the QR code", psQrHide: "Hide the QR code", psPayee: "In your bank app the payee shows as **{p}**, the company that receives payments for {b}.", psWait: "Waiting for your payment… you can switch to your bank app and come back.", psCopiedWait: "Code copied. Now open your bank app → Pix Copia e Cola.", psValid: "Code valid for {t} · your spot is held", psHelp: "Need help? Message us on WhatsApp", psPaidT: "Payment confirmed!", psPaidB: "Your booking #{id} is confirmed. Keep the voucher: it's your receipt.", psClose: "Close", psOverT: "The Pix code expired", psOverB: "We released the spot. If you still want it, you can book again in seconds.", psAgain: "Book again", psErrT: "We couldn't create the Pix code", psErrB: "Your spot is still held. Try again or message us on WhatsApp.", psRetry: "Try again", psWaBtn: "Message on WhatsApp", voucher: "Download voucher", sentTitle: "Your inquiry is ready", sentBody: "We opened WhatsApp with your booking details. You just need to send the message.", okTitle: "We got your inquiry", okBody: "We'll reply shortly on WhatsApp.", nameBad: "Enter your name to continue.", phoneBad: "Enter a valid WhatsApp number, with country and area code.", paxBad: "Choose between {a} and {b} people.", dateBad: "Pick a date on the calendar.", left: "{n} spots left that day.", leftOne: "1 spot left that day.", noDays: "No dates available right now. Message us and we'll sort it out.", calErr: "We couldn't load availability. Please try again.", name: "Name", phone: "WhatsApp", date: "Date", pax: "People", notes: "Comments", hello: "Hi, I'd like to book", bkTitle: "Booking pending", bkBody: "We're holding your spot. To confirm it, message us on WhatsApp before the time runs out.", bkRef: "Booking #{id} · {date} · {n} people", bkTotal: " · Total {total}", bkHold: "Spot held for {t}", bkNote: "If it isn't confirmed in time, the spot is released for other travelers.", bkOver: "Time's up", bkOverNote: "The spot was released. If there's still availability, you can book again.", bkRelease: "Cancel this booking", bkRelTitle: "Booking canceled", bkRelBody: "We released your spot. Choose another date whenever you like.", bkRelErr: "We couldn't cancel the booking. Check your connection and try again.", bkWa: "*Booking #{id}* · {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nHi, I'd like to confirm it.", bkFull: "That day has no room left for that many people. Choose another date or fewer people.", bkGone: "That date is no longer available. Choose another one.", bkLimit: "You already have pending bookings. Confirm or cancel them before making another one.", bkRate: "Too many attempts. Please try again in a few minutes.", bkErr: "We couldn't create the booking. Try again or message us on WhatsApp.", bkSending: "Booking…", payPix: "Pay with Pix", bkBodyPay: "We're holding your spot. Pay with Pix to confirm it now, or message us on WhatsApp.", payTitle: "Pay with Pix", payScan: "Scan the QR code with your bank app or copy the Pix code.", payCopy: "Copy Pix code", payCopied: "Code copied!", payWait: "Waiting for payment… it confirms automatically, don't close this page.", payBusy: "Generating code…", payErr: "We couldn't generate the Pix code. Try again or message us on WhatsApp.", paidTitle: "Payment received!", paidBody: "Your booking is confirmed. We'll contact you on WhatsApp with the details.", paidWa: "\u{2705} *Payment received · Booking #{id}*\n\u{1F4E6} {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nHi, I've paid for the booking.", person: "person", people: "people", adultOne: "adult", adultMany: "adults", childOne: "child", childMany: "children", sumTotal: "Total", sumPickDate: "Pick a date", sumNote: "Nothing is charged yet: first we hold your spot.", sumNotePix: "Nothing is charged yet. Then you pay the exact amount above with Pix.", legalMp: "Your spot is held for a few minutes. Nothing is charged at this step: then you pay with Mercado Pago (card or account balance).", sumNoteMp: "Nothing is charged yet. Then you pay the exact amount above with Mercado Pago (card or account balance).", trSaved: "Spot held", trPay: "Pix payment", trPayMp: "Mercado Pago payment", trWa: "Confirm on WhatsApp", trDone: "Booking confirmed", icsBtn: "Add to my calendar", payAmount: "Amount to pay: {t}", dPkg: "Package", dDate: "Date", dPax: "People", dTotal: "Total", dRef: "Reference", sumHold: "We hold your spot for {n} minutes after booking.", nextPix: "Pay with Pix now to confirm your spot.", nextWa: "Confirm on WhatsApp before the deadline to secure your spot.", nextPaid: "Done: we'll message you on WhatsApp with the trip details.", fullLeft: "That day has {n} spots left. Reduce the number of people or choose another date.", fullNo: "That day is full. Choose another date.", rcNoDate: "To be arranged", rcPax1: "1 person", rcPaxN: "{n} people", timeBad: "Choose a time to continue.", timeFull: "Full", timeLeft: "{n} spots left at {t}", timeLeftOne: "1 spot left at {t}", timeGone: "That time is no longer available. Choose another one.", fullTimeLeft: "At {t} there are {n} spots left. Reduce the number of people or choose another time.", fullTimeNo: "{t} is full. Choose another time.", dTime: "Time", slotLeft: "{n} left", slotLeftOne: "1 left", slotShort: "Only {n}", timeAdj: "We adjusted to {n} people: that's what's left at {t}.", timeAdjOne: "We adjusted to 1 person: that's what's left at {t}.", timeAria: "{t}, {s}", timeHint: "Choose a time to continue.", opt: "Option", itDay: "Day {n}", itPickDay: "Day", itRec: "Recommended", itFree: "We suggest these dates. You can change the date of each service.", itChange: "Choose date and time", itChange2: "Choose date", itModal: "Which day do you want to do {s}?", itRange: "You can choose between {a} and {b}.", itTimeQ: "Choose the time", itOk: "Confirm", itClose: "Close", itPickTime: "Time", itNo: "full", itLeft: "{n} left", itLoading: "Loading the itinerary…", itTime: "Choose the time for {t}.", itFull: "{t} is full on {d}. Choose another start date or another day.", itGen: "Check the itinerary: a day or time still needs to be chosen.", bdDisc: "Package discount ({p}%)", bdPer: "Price per person", dItin: "Itinerary", waItin: "\u{1F5D3} Itinerary:", waTotal: "\u{1F4B0} Total {t}", sumStart: "Start: {d}", payMp: "Pay {t} with Mercado Pago", bkBodyMp: "We're holding your spot. Pay with Mercado Pago to confirm it now, or message us on WhatsApp.", nextMp: "Pay with Mercado Pago now to confirm your spot.", mpWait: "We opened Mercado Pago in another tab. Once you pay, this booking confirms automatically: don't close this page.", mpErr: "We couldn't open Mercado Pago. Try again or message us on WhatsApp.", mpBusy: "Opening Mercado Pago…" }
    : { psKick: "Pagamento seguro com Pix", psWaitD: "Esperando seu pagamento… a confirmação aparece aqui sozinha.", psLoad: "Gerando seu código Pix…", psTitle: "Falta só o Pix", psM1: "Toque em **Copiar código Pix**.", psM2: "Abra o app do seu banco, entre em **Pix → Pix Copia e Cola** e cole o código.", psM3: "Volte aqui: a confirmação aparece **sozinha**, na hora.", psD1: "Abra o app do seu banco no celular e entre em **Pix → Pagar com QR Code**.", psD2: "Aponte a câmera para o **QR Code** e confirme o pagamento.", psD3: "Pronto: a confirmação aparece **aqui, sozinha**.", psQrTip: "Escaneie com o app do seu banco", psQrShow: "Vai pagar com outro celular? Mostrar o QR Code", psQrHide: "Ocultar o QR Code", psPayee: "No app do banco, o recebedor aparece como **{p}**: é a empresa que recebe os pagamentos da {b}.", psWait: "Esperando seu pagamento… pode ir ao app do banco e voltar.", psCopiedWait: "Código copiado. Agora abra o app do seu banco → Pix Copia e Cola.", psValid: "Código válido por {t} · sua vaga fica guardada", psHelp: "Precisa de ajuda? Fale com a gente no WhatsApp", psPaidT: "Pagamento confirmado!", psPaidB: "Sua reserva nº {id} está confirmada. Guarde o voucher: é o seu comprovante.", psClose: "Fechar", psOverT: "O código Pix venceu", psOverB: "Liberamos a vaga. Se ainda quiser, você reserva de novo em segundos.", psAgain: "Reservar de novo", psErrT: "Não conseguimos gerar o Pix", psErrB: "Sua vaga continua guardada. Tente de novo ou fale com a gente no WhatsApp.", psRetry: "Tentar de novo", psWaBtn: "Falar no WhatsApp", voucher: "Baixar voucher", sentTitle: "Sua consulta está pronta", sentBody: "Abrimos o WhatsApp com os dados da sua reserva. Falta só enviar a mensagem.", okTitle: "Recebemos seu pedido", okBody: "Respondemos em breve pelo WhatsApp.", nameBad: "Digite seu nome para continuar.", phoneBad: "Informe um WhatsApp válido, com DDD.", paxBad: "Informe entre {a} e {b} pessoas.", dateBad: "Escolha uma data no calendário.", left: "Restam {n} vagas nesse dia.", leftOne: "Resta 1 vaga nesse dia.", noDays: "Não há datas disponíveis por enquanto. Escreva para nós e resolvemos.", calErr: "Não foi possível carregar a disponibilidade. Tente de novo.", name: "Nome", phone: "WhatsApp", date: "Data", pax: "Pessoas", notes: "Comentários", hello: "Olá, quero reservar", bkTitle: "Reserva pendente", bkBody: "Guardamos a sua vaga. Para confirmar, escreva para nós no WhatsApp antes de o tempo acabar.", bkRef: "Reserva #{id} · {date} · {n} pessoas", bkTotal: " · Total {total}", bkHold: "Vaga guardada por {t}", bkNote: "Se não for confirmada a tempo, a vaga é liberada para outros viajantes.", bkOver: "O tempo acabou", bkOverNote: "A vaga foi liberada. Se ainda houver disponibilidade, você pode reservar de novo.", bkRelease: "Cancelar esta reserva", bkRelTitle: "Reserva cancelada", bkRelBody: "Liberamos a sua vaga. Quando quiser, escolha outra data.", bkRelErr: "Não conseguimos cancelar a reserva. Confira sua conexão e tente de novo.", bkWa: "*Reserva #{id}* · {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nOlá, quero confirmá-la.", bkFull: "Esse dia não tem mais vagas para essa quantidade de pessoas. Escolha outra data ou menos pessoas.", bkGone: "Essa data não está mais disponível. Escolha outra.", bkLimit: "Você já tem reservas pendentes. Confirme ou cancele antes de fazer outra.", bkRate: "Muitas tentativas. Tente de novo em alguns minutos.", bkErr: "Não foi possível criar a reserva. Tente de novo ou escreva para nós no WhatsApp.", bkSending: "Reservando…", payPix: "Pagar com Pix", bkBodyPay: "Guardamos a sua vaga. Pague com Pix para confirmá-la agora, ou escreva para nós no WhatsApp.", payTitle: "Pague com Pix", payScan: "Escaneie o QR no app do seu banco ou copie o código Pix.", payCopy: "Copiar código Pix", payCopied: "Código copiado!", payWait: "Aguardando o pagamento… a confirmação é automática, não feche esta página.", payBusy: "Gerando código…", payErr: "Não foi possível gerar o código Pix. Tente de novo ou escreva para nós no WhatsApp.", paidTitle: "Pagamento recebido!", paidBody: "Sua reserva está confirmada. Entraremos em contato pelo WhatsApp com os detalhes.", paidWa: "\u{2705} *Pagamento recebido · Reserva #{id}*\n\u{1F4E6} {pkg}\n\u{1F4C5} {date}\n\u{1F465} {n}\n\u{1F464} {name}\n\nOlá, já paguei a reserva.", person: "pessoa", people: "pessoas", adultOne: "adulto", adultMany: "adultos", childOne: "criança", childMany: "crianças", sumTotal: "Total", sumPickDate: "Escolha uma data", sumNote: "Nada é cobrado agora: primeiro guardamos a sua vaga.", sumNotePix: "Nada é cobrado agora. Depois você paga com Pix o valor exato acima.", legalMp: "Sua vaga fica reservada por alguns minutos. Nenhuma cobrança neste passo: depois você paga com Mercado Pago (cartão ou saldo).", sumNoteMp: "Nada é cobrado agora. Depois você paga com Mercado Pago (cartão ou saldo) o valor exato acima.", trSaved: "Vaga guardada", trPay: "Pagamento com Pix", trPayMp: "Pagamento com Mercado Pago", trWa: "Confirmar pelo WhatsApp", trDone: "Reserva confirmada", icsBtn: "Adicionar ao meu calendário", payAmount: "Total a pagar: {t}", dPkg: "Pacote", dDate: "Data", dPax: "Pessoas", dTotal: "Total", dRef: "Referência", sumHold: "Guardamos a sua vaga por {n} minutos depois da reserva.", nextPix: "Pague com Pix agora para confirmar a sua vaga.", nextWa: "Confirme pelo WhatsApp antes de o prazo acabar para garantir a sua vaga.", nextPaid: "Pronto: escrevemos pelo WhatsApp com os detalhes da viagem.", fullLeft: "Esse dia tem {n} vagas. Diminua a quantidade de pessoas ou escolha outra data.", fullNo: "Esse dia não tem mais vagas. Escolha outra data.", rcNoDate: "A combinar", rcPax1: "1 pessoa", rcPaxN: "{n} pessoas", timeBad: "Escolha um horário para continuar.", timeFull: "Sem vagas", timeLeft: "Restam {n} vagas às {t}", timeLeftOne: "Resta 1 vaga às {t}", timeGone: "Esse horário não está mais disponível. Escolha outro.", fullTimeLeft: "Às {t} restam {n} vagas. Diminua a quantidade de pessoas ou escolha outro horário.", fullTimeNo: "Às {t} não há mais vagas. Escolha outro horário.", dTime: "Horário", slotLeft: "Restam {n}", slotLeftOne: "Resta 1", slotShort: "Só {n}", timeAdj: "Ajustamos para {n} pessoas: é o que resta às {t}.", timeAdjOne: "Ajustamos para 1 pessoa: é o que resta às {t}.", timeAria: "{t}, {s}", timeHint: "Escolha um horário para continuar.", opt: "Opção", itDay: "Dia {n}", itPickDay: "Dia", itRec: "Recomendado", itFree: "Sugerimos estas datas. Você pode mudar a de cada serviço.", itChange: "Escolher data e horário", itChange2: "Escolher data", itModal: "Que dia você quer fazer {s}?", itRange: "Você pode escolher entre {a} e {b}.", itTimeQ: "Escolha o horário", itOk: "Confirmar", itClose: "Fechar", itPickTime: "Horário", itNo: "sem vagas", itLeft: "restam {n}", itLoading: "Carregando o roteiro…", itTime: "Escolha o horário de {t}.", itFull: "{t} não tem mais vagas em {d}. Escolha outra data de início ou outro dia.", itGen: "Revise o roteiro: falta escolher um dia ou horário.", bdDisc: "Desconto do pacote ({p}%)", bdPer: "Preço por pessoa", dItin: "Roteiro", waItin: "\u{1F5D3} Roteiro:", waTotal: "\u{1F4B0} Total {t}", sumStart: "Início: {d}", payMp: "Pagar {t} com Mercado Pago", bkBodyMp: "Guardamos a sua vaga. Pague com Mercado Pago para confirmá-la agora, ou escreva para nós no WhatsApp.", nextMp: "Pague com Mercado Pago agora para confirmar a sua vaga.", mpWait: "Abrimos o Mercado Pago em outra aba. Quando você pagar, esta reserva se confirma sozinha: não feche esta página.", mpErr: "Não foi possível abrir o Mercado Pago. Tente de novo ou escreva para nós no WhatsApp.", mpBusy: "Abrindo Mercado Pago…" };

  // Textos del precio de niños por edad (tramos que se configuran en el panel).
  var KL = G.lang === "es"
    ? { free: "gratis", at: "al {p}%", age: "Edad", child: "Niño {n}", less1: "Menos de 1 año", one: "1 año", n: "{n} años", agesLbl: "edades", agesBad: "Indicá la edad de cada niño." }
    : G.lang === "en"
    ? { free: "free", at: "at {p}%", age: "Age", child: "Child {n}", less1: "Under 1 year", one: "1 year", n: "{n} years", agesLbl: "ages", agesBad: "Enter the age of each child." }
    : { free: "grátis", at: "a {p}%", age: "Idade", child: "Criança {n}", less1: "Menos de 1 ano", one: "1 ano", n: "{n} anos", agesLbl: "idades", agesBad: "Informe a idade de cada criança." };

  var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.8-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.1.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3z"/><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';

  function waUrl(text) {
    return G.wa ? "https://wa.me/" + G.wa + "?text=" + encodeURIComponent(text) : "/reservas/";
  }

  // ---- Medición: dataLayer / gtag / fbq + registro en el panel (consultas) ----
  var sent = {};
  function track(item, source) {
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "gv_whatsapp_click", item: item || "", page: location.pathname });
      if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { method: "whatsapp", item_name: item || "" });
      if (typeof window.fbq === "function") window.fbq("track", "Contact", window.__GVP && window.__GVP.id ? { content_ids: [window.__GVP.id], content_type: "product" } : {});
    } catch (e) {}
    var key = (item || "") + "|" + location.pathname;
    if (!G.leads || sent[key] && Date.now() - sent[key] < 30000) return;
    sent[key] = Date.now();
    try {
      var body = JSON.stringify({ source: "whatsapp", package: item || "", page: location.pathname, message: source || "" });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/lead", new Blob([body], { type: "application/json" }));
      else fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: body, keepalive: true });
    } catch (e) {}
  }

  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.hasAttribute("data-gv-nolog")) return;
    var href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-gv-wa") || /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) {
      track(a.getAttribute("data-gv-wa") || "", a.hasAttribute("data-gv-bar") ? "barra" : "boton");
    }
  }, true);

  // ---- Botón flotante de WhatsApp (solo si la página no trae uno propio) ----
  function fab() {
    if (!G.wa || doc.querySelector(".tw-fab")) return;
    var a = doc.createElement("a");
    a.className = "tw-fab";
    a.setAttribute("data-gv-wa", "flotante");
    a.setAttribute("aria-label", G.waAria || "WhatsApp");
    a.href = waUrl(G.waGeneric || "Hola");
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = WA_SVG;
    doc.body.appendChild(a);
  }

  // ---- Formulario de consulta de la ficha de paquete ----
  // Dos pasos: 1) Tu viaje (fecha y personas) y 2) Tus datos (nombre, teléfono, comentarios). El teléfono del visitante no se pide (le llega a la agencia con el mensaje de WhatsApp);
  // solo se muestra el campo phone si la agencia no tiene número configurado (el servidor decide).
  // Al enviar: abre wa.me con los datos y guarda la consulta en el panel (si hay base). fx.ts anima los eventos gv:* con Motion.
  function emit(el, name, detail) { el.dispatchEvent(new CustomEvent("gv:" + name, { bubbles: true, detail: detail || {} })); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var t = new Date(); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); }
  function niceDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }

  // Fecha y horario en una sola línea: "03/11/2026 · 09:00 h". El horario sale de la respuesta del servidor o del formulario.
  function whenOf(d, j) { var t = (j && j.time) || (d && d.time) || ""; return niceDate(d && d.date) + (t ? " \u00b7 " + t + " h" : ""); }

  function leadForms() {
    var forms = doc.querySelectorAll("form[data-gv-lead]");
    Array.prototype.forEach.call(forms, function (f) {
      var msgs = f.querySelectorAll(".gv-lead-msg"), msg = msgs[0]; // un mensaje de estado por paso: msg apunta al del paso visible
      var fields = f.querySelector("[data-fields]"), sentBox = f.querySelector("[data-sent]");
      var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
      var dateEl = q("date"), paxEl = q("pax"), nameEl = q("name"), phoneEl = q("phone");
      var timeEl = q("time"), timesBox = f.querySelector("[data-times]"), timeList = f.querySelector("[data-time-list]"); // reserva por horario (solo si el paquete la tiene)
      var errOf = function (el) { return el && f.querySelector('[data-err="' + el.name + '"]'); };
      var minus = f.querySelector('[data-pax="-1"]'), plus = f.querySelector('[data-pax="1"]');
      if (dateEl) dateEl.min = today();

      var X = G.lang === "es" ? { cal: "Ver calendario completo", goPix: "Pagar con Pix", goMp: "Pagar con tarjeta" } : G.lang === "en" ? { cal: "See full calendar", goPix: "Pay with Pix", goMp: "Pay by card" } : { cal: "Ver calendário completo", goPix: "Pagar com Pix", goMp: "Pagar com cartão" };
      function setErr(el, text) {
        var p = errOf(el);
        if (!el || !p) return;
        if (text) { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", p.id); p.textContent = text; p.hidden = false; }
        else { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); p.textContent = ""; p.hidden = true; }
      }
      // Límites de personas: 1–99 por defecto; en paquetes con reserva por fecha los fija el panel (mínimo/máximo) y el cupo del día elegido (curMax).
      var PMIN = Number(f.getAttribute("data-min-pax")) || 1, PMAX = Number(f.getAttribute("data-max-pax")) || 99, curMax = PMAX;
      // Paquetes/servicios que aceptan niños: el formulario trae Adultos y Niños; "pax" es un campo oculto que siempre vale adultos + niños,
      // así el mínimo/máximo, el cupo del día, el total y la reserva siguen funcionando con el total de personas.
      var kidsOn = f.hasAttribute("data-kids"), adEl = q("adults"), chEl = q("children");
      // Tramos de precio por edad (data-kid-tiers): [{from,to,pct}]. Sin tramos, los niños pagan el precio completo y no se pregunta la edad.
      var kidTiers = []; try { kidTiers = JSON.parse(f.getAttribute("data-kid-tiers") || "[]") || []; } catch (e) { kidTiers = []; }
      // Tramos que valen solo en algunas opciones (data-kid-scope: índices). En las demás los niños pagan tarifa de adulto: no se pide edad.
      var allTiers = kidTiers, kidScope = []; try { kidScope = JSON.parse(f.getAttribute("data-kid-scope") || "[]") || []; } catch (e) { kidScope = []; }
      function scopeTiers() {
        if (!kidScope.length) return;
        var o = f.querySelector('input[name="option"]:checked'), on = !o || kidScope.indexOf(o.value) >= 0;
        kidTiers = on ? allTiers : [];
        var info = f.querySelector("[data-kid-info]");
        if (info) { var ul = info.querySelector("ul"), full = info.querySelector("[data-kid-full]"); if (ul) ul.hidden = !on; if (full) full.hidden = on; }
      }
      // Paquete que combina servicios (data-kid-mode="tab"): el % sale de la política de cada servicio y se muestra por edad ("1 niño de 6 años × R$ 310").
      var kidTab = f.getAttribute("data-kid-mode") === "tab";
      var agesBox = f.querySelector("[data-ages]"), agesList = f.querySelector("[data-ages-list]"), agesErr = f.querySelector('[data-err="ages"]');
      // Tramo de un niño: % del precio adulto (pct) o precio fijo en centavos (amt), que se pasa a % del precio que se está reservando (tope 100%).
      function kidTier(age) { for (var i = 0; i < kidTiers.length; i++) if (age >= kidTiers[i].from && age <= kidTiers[i].to) return kidTiers[i]; return null; }
      function kidPct(age) { var t = kidTier(age); if (!t) return 100; if (t.amt != null) return unit > 0 ? Math.min(100, t.amt * 100 / unit) : 100; return t.pct; }
      // Para agrupar y rotular: "2 niños al 50%" o, con precio fijo, "2 niños × R$ 100".
      function kInfo(age) {
        var has = age !== null && age !== undefined, t = has ? kidTier(age) : null, pc = has ? kidPct(age) : 100, fx = !!(t && t.amt != null && t.amt > 0 && pc < 100);
        return { k: fx ? "f" + t.amt : "p" + pc, pc: pc, fx: fx, each: Math.round(unit * pc / 100) };
      }
      function getAges() { var out = []; if (agesList) Array.prototype.forEach.call(agesList.querySelectorAll("select"), function (s) { out.push(s.value === "" ? null : Number(s.value)); }); return out; }
      function ageOpts() { var h = '<option value="">' + KL.age + "</option>"; for (var i = 0; i <= 17; i++) h += '<option value="' + i + '">' + (i === 0 ? KL.less1 : i === 1 ? KL.one : KL.n.replace("{n}", i)) + "</option>"; return h; }
      // Un selector de edad por cada niño; conserva lo ya elegido al sumar o quitar niños.
      function renderAges() {
        if (!agesBox) return;
        if (!kidTiers.length) { agesBox.hidden = true; return; }
        var c = Math.max(0, Math.round(Number(chEl.value)) || 0);
        agesBox.hidden = c < 1;
        while (agesList.children.length > c) agesList.removeChild(agesList.lastChild);
        for (var i = agesList.children.length; i < c; i++) {
          var w = doc.createElement("div");
          w.innerHTML = '<label class="tw-label-f" for="gv-age-' + i + '">' + KL.child.replace("{n}", i + 1) + '</label><select id="gv-age-' + i + '" class="tw-field mt-1.5">' + ageOpts() + "</select>";
          w.querySelector("select").addEventListener("change", function () { if (agesErr) { agesErr.hidden = true; agesErr.textContent = ""; } });
          agesList.appendChild(w);
        }
      }
      function kidsFit() {
        var max = Math.max(1, curMax), a = Math.max(1, Math.round(Number(adEl.value)) || 1), c = Math.max(0, Math.round(Number(chEl.value)) || 0);
        if (a > max) a = max;
        if (a + c > max) c = max - a;
        if (a + c < PMIN) a = PMIN - c;
        adEl.value = a; chEl.value = c; paxEl.value = a + c;
      }
      function qtyBtn(kind, dir) { return f.querySelector('[data-qty="' + kind + ':' + dir + '"]'); }
      function kidsDetail(d) {
        var a = Math.round(Number(d && d.adults)) || 0, c = Math.round(Number(d && d.children)) || 0;
        var ag = kidTiers.length ? getAges().filter(function (x) { return x !== null; }) : [];
        return kidsOn && c > 0 ? a + " " + (a === 1 ? L.adultOne : L.adultMany) + " + " + c + " " + (c === 1 ? L.childOne : L.childMany) + (ag.length === c ? ", " + KL.agesLbl + " " + ag.join(", ") : "") : "";
      }
      // Reemplaza "{n} personas" (o "{n}") por el total y, si viajan niños, el detalle entre paréntesis.
      function nPax(tpl, n, d) { var det = kidsDetail(d); return det ? tpl.replace("{n} " + L.people, n + " " + L.people + " (" + det + ")").replace("{n}", n) : tpl.replace("{n}", n); }
      function leadMsg(d) { var m = String(d.message || "").trim(), det = kidsDetail(d); return det ? det + (m ? " \u00b7 " + m : "") : m; }
      function clampPax() { if (kidsOn) { kidsFit(); return Number(paxEl.value); } var n = Math.round(Number(paxEl.value)); return isFinite(n) ? Math.min(curMax, Math.max(PMIN, n)) : Math.min(curMax, Math.max(PMIN, 2)); }
      function paxMsg() { return L.paxBad.replace("{a}", PMIN).replace("{b}", curMax); }
      function syncPax() {
        if (kidsOn) {
          kidsFit(); renderAges();
          var a = Number(adEl.value), c = Number(chEl.value), t = a + c, set = function (kind, dir, off) { var b = qtyBtn(kind, dir); if (b) b.disabled = off; };
          set("adults", -1, a <= 1 || t <= PMIN); set("adults", 1, t >= curMax); set("children", -1, c <= 0 || t <= PMIN); set("children", 1, t >= curMax);
          return;
        }
        var n = Number(paxEl.value) || 1; if (minus) minus.disabled = n <= PMIN; if (plus) plus.disabled = n >= curMax;
      }
      syncPax();
      if (kidsOn) {
        Array.prototype.forEach.call(f.querySelectorAll("[data-qty]"), function (b) {
          b.addEventListener("click", function () {
            var p = b.getAttribute("data-qty").split(":"), el = p[0] === "adults" ? adEl : chEl;
            el.value = Math.max(p[0] === "adults" ? 1 : 0, (Math.round(Number(el.value)) || 0) + Number(p[1]));
            msg.className = "gv-lead-msg"; msg.textContent = "";
            syncPax(); emit(f, "pax", { el: el });
          });
        });
        [adEl, chEl].forEach(function (el) {
          el.addEventListener("input", function () { paxEl.value = (Math.round(Number(adEl.value)) || 0) + (Math.round(Number(chEl.value)) || 0); });
          el.addEventListener("blur", function () { if (el.value !== "") syncPax(); });
        });
      }

      Array.prototype.forEach.call(f.querySelectorAll("[data-pax]"), function (b) {
        b.addEventListener("click", function () {
          paxEl.value = Math.min(curMax, Math.max(PMIN, clampPax() + Number(b.getAttribute("data-pax"))));
          msg.className = "gv-lead-msg"; msg.textContent = "";
          syncPax(); emit(f, "pax", { el: paxEl });
        });
      });
      paxEl.addEventListener("input", syncPax);
      if (!kidsOn) paxEl.addEventListener("blur", function () { if (paxEl.value !== "") { paxEl.value = clampPax(); syncPax(); } });
      [nameEl, phoneEl].forEach(function (el) { if (el) el.addEventListener("input", function () { setErr(el, ""); }); });

      // ---- Itinerario de un paquete que combina servicios (form[data-bundle]) ----
      // Al elegir la fecha de inicio se pide /api/avail?start=: un renglón por servicio con su día (y horario). En modo "libre" el cliente puede
      // mover cada servicio dentro de los días del paquete; si la agencia no fijó el horario de un servicio que se reserva por horario, lo elige él.
      // El campo oculto "plan" lleva la elección al servidor y el máximo de personas pasa a ser el del servicio con menos lugar.
      var BU = null; try { BU = JSON.parse(f.getAttribute("data-bundle") || "null"); } catch (e) { BU = null; }
      var itList = f.querySelector("[data-itin-list]"), itHint = f.querySelector("[data-itin-hint]"), itHintTxt = itHint ? itHint.textContent : "", planEl = q("plan"), itErr = f.querySelector('[data-err="plan"]');
      var IT = null, SEL = {}, calLeft = PMAX, itReq = 0;
      var fShort = new Intl.DateTimeFormat(LOC, { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
      function shortDay(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? fShort.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : ""; }
      function itDayN(day) { return Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(IT.start + "T00:00:00Z")) / 864e5) + 1; }
      function itOpt(it, day) { var d = day || SEL[it.slug].day; for (var i = 0; i < it.days.length; i++) if (it.days[i].day === d) return it.days[i]; return null; }
      function bestSlot(o) { var m = 0; (o ? o.slots : []).forEach(function (x) { if (x.left > m) m = x.left; }); return m; }
      // Lugares que quedan para un servicio con el día/horario elegido (null = el servicio no limita: no se reserva por fecha).
      function itLeft(it, day) {
        if (!it.reservable) return null;
        var o = itOpt(it, day); if (!o) return 0;
        if (!it.pick_time) return o.left;
        var t = !day || day === SEL[it.slug].day ? SEL[it.slug].time : "";
        if (!t) return bestSlot(o);
        for (var i = 0; i < o.slots.length; i++) if (o.slots[i].t === t) return o.slots[i].left;
        return 0;
      }
      function itMax() { var m = null; if (IT) IT.items.forEach(function (it) { var l = itLeft(it); if (l != null) m = m == null ? l : Math.min(m, l); }); return m; }
      function autoTime(it) { if (!it.pick_time || SEL[it.slug].time) return; var o = itOpt(it), open = (o ? o.slots : []).filter(function (x) { return x.left > 0; }); if (open.length === 1) SEL[it.slug].time = open[0].t; }
      function itErrClear() { if (itErr) { itErr.hidden = true; itErr.textContent = ""; } if (itList) Array.prototype.forEach.call(itList.querySelectorAll("[data-bad]"), function (x) { x.removeAttribute("data-bad"); }); }
      function itSync(quiet) {
        if (planEl) planEl.value = IT ? JSON.stringify(IT.items.map(function (it) { return { slug: it.slug, day: SEL[it.slug].day, time: SEL[it.slug].time || "" }; })) : "";
        if (!IT) return;
        var m = itMax(); curMax = Math.max(1, Math.min(PMAX, calLeft, m == null ? PMAX : m)); paxEl.value = clampPax(); syncPax();
        if (!quiet) emit(f, "pax", { el: planEl });
      }
      function leftLbl(n) { return n == null ? "" : n <= 0 ? L.itNo : n <= 5 ? L.itLeft.replace("{n}", n) : ""; }
      function itLines(list) { return (list || []).map(function (x) { return "\u2022 " + shortDay(x.day) + (x.time ? " " + x.time : "") + " \u00b7 " + x.title + (x.option ? " (" + x.option + ")" : ""); }); }
      function itNow() { return IT ? IT.items.map(function (it) { return { title: it.title, option: it.option, day: SEL[it.slug].day, time: SEL[it.slug].time || "" }; }).sort(function (a, b) { return (a.day + a.time) < (b.day + b.time) ? -1 : 1; }) : []; }
      function sel(lbl, attr, slug, opts, onChange) {
        var w = doc.createElement("label"), se = doc.createElement("select");
        w.appendChild(doc.createTextNode(lbl)); se.setAttribute(attr, slug);
        opts.forEach(function (o) { var op = doc.createElement("option"); op.value = o.v; op.textContent = o.t; if (o.off) op.disabled = true; if (o.on) op.selected = true; se.appendChild(op); });
        se.addEventListener("change", function () { onChange(se.value); itErrClear(); itSync(); itRender(); var again = itList.querySelector("[" + attr + '="' + slug + '"]'); if (again) again.focus(); });
        w.appendChild(se); return w;
      }
      function itRender() {
        if (!itList) return;
        itList.textContent = ""; itList.hidden = !IT;
        if (itHint) { itHint.hidden = !!IT; if (!IT) itHint.textContent = itHintTxt; }
        if (!IT) return;
        if (itHint && IT.mode === "libre") { itHint.hidden = false; itHint.textContent = L.itFree; }
        var pax = Math.round(Number(paxEl.value)) || PMIN;
        IT.items.forEach(function (it) {
          var s = SEL[it.slug], li = doc.createElement("li"), head = doc.createElement("div"), nm = doc.createElement("div"), b = doc.createElement("b"), dd = doc.createElement("span"), ctl = doc.createElement("div");
          li.className = "gvi-r"; li.setAttribute("data-slug", it.slug); head.className = "gvi-h"; dd.className = "gvi-d"; ctl.className = "gvi-ctl";
          b.textContent = it.title; nm.appendChild(b);
          if (it.option) { var sm = doc.createElement("small"); sm.textContent = it.option; nm.appendChild(sm); }
          dd.textContent = L.itDay.replace("{n}", itDayN(s.day)) + " \u00b7 " + shortDay(s.day) + (s.time ? " \u00b7 " + s.time : "");
          head.appendChild(nm); head.appendChild(dd); li.appendChild(head);
          // Modo libre: un botón abre una ventana con los días (y horarios) de ese servicio; el cliente toca y confirma.
          if (IT.mode === "libre" && it.days.length > 1) {
            var pb = doc.createElement("button"); pb.type = "button"; pb.className = "gvi-pick"; pb.setAttribute("data-itd", it.slug);
            pb.textContent = it.pick_time ? L.itChange : L.itChange2;
            pb.addEventListener("click", function () { itModal(it); });
            ctl.appendChild(pb);
          } else if (it.pick_time) {
            var o = itOpt(it);
            ctl.appendChild(sel(L.itPickTime, "data-itt", it.slug, [{ v: "", t: L.itPickTime + "\u2026", on: !s.time }].concat((o ? o.slots : []).map(function (x) { return { v: x.t, t: x.t + (leftLbl(x.left) ? " \u00b7 " + leftLbl(x.left) : ""), off: x.left < pax && x.t !== s.time, on: x.t === s.time }; })),
              function (v) { SEL[it.slug].time = v; }));
          }
          if (ctl.children.length) li.appendChild(ctl);
          itList.appendChild(li);
        });
      }
      // Ventana para elegir el día (y el horario) de un servicio dentro de los días del paquete.
      function esc(v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
      function itModal(it) {
        var pax = Math.round(Number(paxEl.value)) || PMIN, cur = { day: SEL[it.slug].day, time: SEL[it.slug].time || "" };
        var back = doc.createElement("div"), box = doc.createElement("div"), last = doc.activeElement;
        back.className = "gvm"; box.className = "gvm-b"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
        back.appendChild(box); doc.body.appendChild(back); doc.body.classList.add("gvm-on");
        function close() { doc.removeEventListener("keydown", key); back.remove(); doc.body.classList.remove("gvm-on"); if (last && last.focus) last.focus(); }
        function key(e) { if (e.key === "Escape") close(); }
        doc.addEventListener("keydown", key);
        back.addEventListener("click", function (e) { if (e.target === back) close(); });
        function ok() { SEL[it.slug] = { day: cur.day, time: cur.time }; itErrClear(); itSync(); itRender(); close(); var again = itList.querySelector('[data-itd="' + it.slug + '"]'); if (again) again.focus(); }
        // Día recomendado: el del itinerario de la agencia si tiene lugar; si no, el primero con lugar.
        function room(x) { var l = it.reservable ? (it.pick_time ? bestSlot(x) : x.left) : null; return l == null || l >= pax; }
        var rec = ""; it.days.forEach(function (x) { if (x.day === it.def && room(x)) rec = x.day; }); if (!rec) for (var ri = 0; ri < it.days.length; ri++) if (room(it.days[ri])) { rec = it.days[ri].day; break; }
        function draw() {
          var d0 = it.days[0].day, d1 = it.days[it.days.length - 1].day, o = itOpt(it, cur.day);
          var h = '<div class="gvm-h"><b id="gvm-t">' + esc(L.itModal.replace("{s}", it.title)) + '</b><button type="button" class="gvm-x" data-x aria-label="' + esc(L.itClose) + '">\u00d7</button></div>' +
            '<p class="gvm-p">' + esc(L.itRange.replace("{a}", shortDay(d0)).replace("{b}", shortDay(d1))) + "</p><div class=\"gvm-days\">";
          it.days.forEach(function (x) {
            var l = it.reservable ? (it.pick_time ? bestSlot(x) : x.left) : null, off = l != null && l < pax, on = x.day === cur.day;
            h += '<button type="button" class="gvm-d" data-d="' + x.day + '"' + (off ? " disabled" : "") + ' aria-pressed="' + on + '"><b>' + esc(shortDay(x.day)) + "</b><small>" + esc(off ? L.itNo : x.day === rec ? L.itRec : leftLbl(l) || " ") + "</small>" + (x.day === rec && !off ? '<i class="gvm-rec" aria-hidden="true">\u2605</i>' : "") + "</button>";
          });
          h += "</div>";
          if (it.pick_time && o) {
            h += '<p class="gvm-p gvm-q">' + esc(L.itTimeQ) + '</p><div class="gvm-ts">';
            o.slots.forEach(function (x) { var off = x.left < pax; h += '<button type="button" class="gvm-t" data-t="' + esc(x.t) + '"' + (off ? " disabled" : "") + ' aria-pressed="' + (x.t === cur.time) + '">' + esc(x.t) + (leftLbl(x.left) ? "<small>" + esc(leftLbl(x.left)) + "</small>" : "") + "</button>"; });
            h += "</div>";
          }
          h += '<button type="button" class="tw-btn tw-btn--primary gvm-ok" data-ok' + (!cur.day || (it.pick_time && !cur.time) ? " disabled" : "") + "><span>" + esc(L.itOk) + "</span></button>";
          box.innerHTML = h; box.setAttribute("aria-labelledby", "gvm-t");
          box.querySelector("[data-x]").addEventListener("click", close);
          box.querySelector("[data-ok]").addEventListener("click", ok);
          Array.prototype.forEach.call(box.querySelectorAll("[data-d]"), function (b) { b.addEventListener("click", function () { var d = b.getAttribute("data-d"); if (d !== cur.day) { cur.day = d; cur.time = ""; var oo = itOpt(it, d), open = (oo ? oo.slots : []).filter(function (x) { return x.left >= pax; }); if (open.length === 1) cur.time = open[0].t; } draw(); var f2 = box.querySelector(it.pick_time ? "[data-t]:not([disabled])" : "[data-ok]"); if (f2) f2.focus(); }); });
          Array.prototype.forEach.call(box.querySelectorAll("[data-t]"), function (b) { b.addEventListener("click", function () { cur.time = b.getAttribute("data-t"); draw(); box.querySelector("[data-ok]").focus(); }); });
        }
        draw();
        var first = box.querySelector('[data-d][aria-pressed="true"]') || box.querySelector("[data-d]:not([disabled])"); if (first) first.focus();
      }
      // Elige el día sugerido de cada servicio (o el primero con lugar para las personas elegidas) y, si hay un solo horario libre, ese horario.
      function itinLoad(day, left) {
        calLeft = left == null ? PMAX : left; IT = null; SEL = {}; itErrClear(); itRender();
        if (itHint) itHint.textContent = L.itLoading;
        var my = ++itReq;
        fetch("/api/avail?slug=" + encodeURIComponent(f.getAttribute("data-slug") || "") + "&start=" + encodeURIComponent(day)).then(function (r) { return r.json(); })
          .then(function (d) {
            if (my !== itReq || !d || !d.items) return;
            IT = d; var pax = Math.round(Number(paxEl.value)) || PMIN;
            d.items.forEach(function (it) {
              SEL[it.slug] = { day: it.def, time: it.time || "" };
              var l = itLeft(it, it.def);
              if (l != null && l < pax) for (var i = 0; i < it.days.length; i++) { var x = itLeft(it, it.days[i].day); if (x >= pax) { SEL[it.slug].day = it.days[i].day; break; } }
              autoTime(it);
            });
            itSync(true); itRender(); emit(f, "pax", { el: planEl });
          })
          .catch(function () { if (my === itReq && itHint) itHint.textContent = L.calErr; });
      }
      function itinClear() { itReq++; IT = null; SEL = {}; calLeft = PMAX; if (planEl) planEl.value = ""; itErrClear(); itRender(); }
      if (BU) f.addEventListener("gv:pax", function (e) { if (IT && !(e.detail && e.detail.el === planEl)) itRender(); });

      // ---- Calendario de disponibilidad (solo si el paquete tiene reserva por fecha: se activa en el panel > Disponibilidad) ----
      // Pide los días abiertos a /api/avail (público) mes por mes; elegir un día llena el campo oculto "date" y limita las personas al cupo que queda.
      var calBox = f.querySelector("[data-cal]"), calApi = null;
      function initCal() {
        var loc = LOC, startDow = G.lang === "es" ? 1 : 0, slug = f.getAttribute("data-slug") || "";
        var titleEl = calBox.querySelector("[data-cal-title]"), gridEl = calBox.querySelector("[data-cal-grid]"), noteEl = calBox.querySelector("[data-cal-note]");
        var prevB = calBox.querySelector('[data-cal-nav="-1"]'), nextB = calBox.querySelector('[data-cal-nav="1"]');
        var cache = {}, meta = null, month = "", want = "", picked = "", pickedNote = "", slotMap = {}; // slotMap: horarios de cada día (día -> [{t, left}])
        var fMonth = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric", timeZone: "UTC" });
        var fWd = new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" });
        var fFull = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
        function mdate(m, d) { var p = m.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, d || 1)); }
        function shift(m, n) { var d = mdate(m); d.setUTCMonth(d.getUTCMonth() + n); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1); }
        function leftText(n) { return n === 1 ? L.leftOne : L.left.replace("{n}", n); }
        function el(tag, cls, text) { var e = doc.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; }
        function load(m) {
          var key = m || "now";
          if (cache[key]) return Promise.resolve(cache[key]);
          return fetch("/api/avail?slug=" + encodeURIComponent(slug) + "&month=" + encodeURIComponent(m || "")).then(function (r) { return r.json(); })
            .then(function (d) { if (!d || !d.enabled) throw 0; cache[key] = cache[d.month] = d; return d; });
        }
        // Próximas fechas con lugar, a un toque (el mes completo queda detrás de "Ver calendario").
        var calEl = calBox.querySelector(".tw-cal"), strip = el("div", "gv-strip"), stripAll = el("button", "gv-strip-all", X.cal);
        stripAll.type = "button"; calEl.insertBefore(strip, calEl.firstChild); calEl.insertBefore(stripAll, noteEl);
        stripAll.addEventListener("click", function () { full(true); var b = gridEl.querySelector("button[data-day]"); if (b) b.focus(); });
        function full(on) { calEl.classList.toggle("is-strip", !on); }
        var nextDays = [], fMon = new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" });
        function drawStrip() {
          var all = {}; Object.keys(cache).forEach(function (k) { var d = cache[k].days || {}; Object.keys(d).forEach(function (x) { if (d[x] > 0) all[x] = d[x]; }); });
          nextDays = Object.keys(all).sort().slice(0, 5).map(function (k) { return { day: k, left: all[k] }; });
          strip.textContent = "";
          nextDays.forEach(function (o) {
            var dt = mdate(o.day.slice(0, 7), +o.day.slice(8)), b = el("button", "gv-sd");
            b.type = "button"; b.setAttribute("data-day", o.day); b.setAttribute("aria-label", fFull.format(dt) + ". " + leftText(o.left));
            b.appendChild(el("small", "", fWd.format(dt).replace(".", ""))); b.appendChild(el("b", "", String(+o.day.slice(8)))); b.appendChild(el("small", "", fMon.format(dt).replace(".", "")));
            b.addEventListener("click", function () { choose(o.day, true); });
            strip.appendChild(b);
          });
          strip.hidden = stripAll.hidden = !nextDays.length;
          if (!nextDays.length) full(true);
          mark(); f.__gvDays = nextDays; emit(f, "days", { days: nextDays });
        }
        // Elige un día aunque sea de otro mes que el dibujado (carga ese mes si hace falta).
        function choose(day, user) {
          return load(day.slice(0, 7)).then(function (d) { if (d.days[day] == null) return; if (d.month !== month) draw(d); pick(day, d.days[day], user); }).catch(function () { noteEl.textContent = L.calErr; });
        }
        f.addEventListener("gv:pickday", function (e) { if (e.detail && e.detail.day) choose(e.detail.day, false); });
        function mark() {
          Array.prototype.forEach.call(strip.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-day") === picked ? "true" : "false"); });
          if (picked && !nextDays.some(function (o) { return o.day === picked; })) full(true);
          Array.prototype.forEach.call(gridEl.querySelectorAll("button[data-day]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-day") === picked ? "true" : "false"); });
        }
        // Con reserva por horario el cupo vale por horario: "Quedan N lugares ese día" engañaría (N es el del mejor horario), así que ahí la nota la da cada horario.
        function pick(day, left, user) {
          var byT = !!(meta && meta.by_time), was = curPax();
          picked = day; pickedNote = byT ? "" : leftText(left);
          dateEl.value = day; setErr(dateEl, "");
          pickTime("");
          curMax = Math.min(PMAX, left); paxEl.value = clampPax(); syncPax();
          if (byT && curPax() < was) pickedNote = leftText(left); // el mejor horario de ese día no alcanza para todas las personas: se avisa
          noteEl.textContent = pickedNote; mark(); renderTimes(user); emit(f, "pax", { el: paxEl });
          if (BU) itinLoad(day, left);
          emit(f, "day", { day: day });
        }
        // 1) Botones de horario del día elegido: hora + cuántos lugares quedan (solo cuando son pocos). Sin lugar = deshabilitado.
        //    Si a un horario le quedan menos lugares que las personas ya elegidas se marca ("Solo 2"): sigue elegible, pero al tocarlo se avisa que se ajustan las personas.
        function curPax() { return Math.round(Number(paxEl.value)) || PMIN; }
        function slotSub(s, pax) {
          if (!s.left) return L.timeFull;
          if (s.left < pax) return L.slotShort.replace("{n}", s.left);
          return s.left <= 5 ? (s.left === 1 ? L.slotLeftOne : L.slotLeft.replace("{n}", s.left)) : "";
        }
        // Horarios propios de cada opción (data-opt-times: {índice: ["20:00"]}): solo se muestran los de la opción elegida.
        var optTimes = null; try { optTimes = JSON.parse(f.getAttribute("data-opt-times") || "null"); } catch (e) { optTimes = null; }
        function allowedTimes() { if (!optTimes) return null; var o = f.querySelector('input[name="option"]:checked'); return o && optTimes[o.value] ? optTimes[o.value] : null; }
        function renderTimes(reveal) {
          if (!timesBox) return;
          var ok = allowedTimes(), list = (picked ? (slotMap[picked] || []) : []).filter(function (s) { return !ok || ok.indexOf(s.t) >= 0; }), cur = timeEl.value, pax = curPax();
          if (ok && cur && ok.indexOf(cur) < 0) { timeEl.value = ""; cur = ""; }
          timeList.textContent = "";
          timesBox.hidden = !list.length;
          list.forEach(function (s) {
            var sub = slotSub(s, pax), b = el("button", "tw-cal-day tw-slot");
            b.appendChild(el("span", "", s.t));
            if (sub) b.appendChild(el("small", "", sub));
            b.type = "button"; b.setAttribute("data-time", s.t); b.setAttribute("aria-pressed", s.t === cur ? "true" : "false");
            b.setAttribute("aria-label", sub ? L.timeAria.replace("{t}", s.t).replace("{s}", sub) : s.t);
            if (s.left && s.left < pax) b.setAttribute("data-short", "1");
            if (!s.left) b.disabled = true;
            else b.addEventListener("click", (function (t, left) { return function () { pickTime(t, left, true); }; })(s.t, s.left));
            timeList.appendChild(b);
          });
          // Un solo horario con lugar: se elige solo (un toque menos). Si hay varios, elige el cliente.
          var open = list.filter(function (s) { return s.left > 0; });
          if (!timeEl.value && open.length === 1) pickTime(open[0].t, open[0].left);
          // Después de tocar un día, los horarios aparecen debajo del calendario: en el celular quedaban fuera de pantalla.
          if (reveal && !timesBox.hidden && timesBox.scrollIntoView) {
            var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            timesBox.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
          }
        }
        // 6) Elegir un horario ajusta el cupo de personas al de ese horario. Con t vacío solo se limpia la elección.
        function pickTime(t, left) {
          if (!timeEl) return;
          timeEl.value = t || ""; setErr(timeEl, "");
          if (t) {
            var was = curPax();
            curMax = Math.min(PMAX, left); paxEl.value = clampPax(); syncPax();
            // Si el horario no alcanza para las personas que había elegido, se avisa en vez de recortar en silencio.
            var now = curPax();
            noteEl.textContent = now < was ? (now === 1 ? L.timeAdjOne : L.timeAdj.replace("{n}", now)).replace("{t}", t)
              : left === 1 ? L.timeLeftOne.replace("{t}", t) : L.timeLeft.replace("{n}", left).replace("{t}", t);
          }
          Array.prototype.forEach.call(timeList.querySelectorAll("button[data-time]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-time") === t ? "true" : "false"); });
          emit(f, "pax", { el: timeEl });
        }
        function draw(d) {
          meta = d; month = want = d.month; Object.keys(d.slots || {}).forEach(function (k) { slotMap[k] = d.slots[k]; });
          titleEl.textContent = fMonth.format(mdate(month));
          prevB.disabled = month <= d.from_month; nextB.disabled = month >= d.to_month;
          gridEl.textContent = "";
          for (var i = 0; i < 7; i++) gridEl.appendChild(el("span", "tw-cal-wd", fWd.format(new Date(Date.UTC(2026, 0, 4 + (startDow + i) % 7)))));
          var lead = (mdate(month).getUTCDay() - startDow + 7) % 7, n = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
          for (var k = 0; k < lead; k++) gridEl.appendChild(el("span", "", ""));
          for (var day = 1; day <= n; day++) {
            var key = month + "-" + pad(day), left = d.days[key];
            if (left == null) { gridEl.appendChild(el("span", "tw-cal-day", String(day))); continue; }
            var b = el("button", "tw-cal-day", String(day));
            b.type = "button"; b.setAttribute("data-day", key); b.setAttribute("aria-label", fFull.format(mdate(month, day)) + ". " + leftText(left));
            b.addEventListener("click", (function (key, left) { return function () { pick(key, left, true); }; })(key, left));
            gridEl.appendChild(b);
          }
          mark();
          noteEl.textContent = pickedNote || (Object.keys(d.days).length ? "" : L.noDays);
          renderTimes();
        }
        function start(m, tries) {
          load(m).then(function (d) {
            if (!Object.keys(d.days).length && d.month < d.to_month && tries > 0) return start(shift(d.month, 1), tries - 1);
            full(false); draw(d); drawStrip();
            // A fin de mes quedan pocos días: se completan con los del mes siguiente.
            if (nextDays.length < 5 && d.month < d.to_month) load(shift(d.month, 1)).then(drawStrip).catch(function () {});
          }).catch(function () { noteEl.textContent = L.calErr; });
        }
        Array.prototype.forEach.call(calBox.querySelectorAll("[data-cal-nav]"), function (b) {
          b.addEventListener("click", function () {
            // "want" = último mes pedido: toques seguidos avanzan de a un mes y solo se dibuja la respuesta más reciente.
            var w = shift(want || month, Number(b.getAttribute("data-cal-nav")));
            if (meta && (w < meta.from_month || w > meta.to_month)) return;
            want = w;
            load(w).then(function (d) { if (w === want) draw(d); }).catch(function () { noteEl.textContent = L.calErr; });
          });
        });
        // Cambiar las personas (botones − / +, adultos / niños) re-marca qué horarios alcanzan, sin perder el horario elegido.
        f.addEventListener("gv:pax", function (e) { if (timesBox && !timesBox.hidden && !(e.detail && e.detail.el === timeEl)) renderTimes(); });
        f.addEventListener("change", function (e) { if (e.target && e.target.name === "option" && timesBox && optTimes) renderTimes(); }); // horario propio de cada opción
        start("", 6);
        return {
          reset: function () { if (BU) itinClear(); emit(f, "day", { day: "" }); picked = ""; pickedNote = ""; dateEl.value = ""; pickTime(""); curMax = PMAX; if (meta) draw(meta); else noteEl.textContent = ""; },
          // Vuelve a pedir los lugares al servidor (después de reservar, liberar o si el día se llenó) y avisa con una nota si hace falta.
          refresh: function (note, keep) {
            var was = keep ? picked : "", wasTime = keep && timeEl ? timeEl.value : "";
            if (BU) itinClear();
            cache = {}; picked = ""; pickedNote = ""; dateEl.value = ""; curMax = PMAX; paxEl.value = clampPax(); syncPax(); pickTime("");
            load(month || "").then(function (d) {
              draw(d); drawStrip();
              if (was && d.days[was] != null) {
                pick(was, d.days[was]); // conserva el día; si el horario elegido sigue con lugar, también se conserva
                var s = (slotMap[was] || []).filter(function (x) { return x.t === wasTime && x.left > 0; })[0];
                if (s) pickTime(s.t, s.left);
              }
              if (note) noteEl.textContent = note;
            }).catch(function () { noteEl.textContent = L.calErr; });
          },
          focus: function () { var b = (calEl.classList.contains("is-strip") && strip.querySelector("button")) || gridEl.querySelector('[aria-pressed="true"]') || gridEl.querySelector("button[data-day]") || prevB; if (b) b.focus(); }
        };
      }
      if (calBox) calApi = initCal();

      // ---- Pasos del formulario: 1 = fecha y personas, 2 = datos de contacto ----
      var panels = f.querySelectorAll("[data-step]"), stepItems = f.querySelectorAll("[data-stepi]"), step = 1;
      var recapBox = f.querySelector("[data-recap]");
      function collect() { var d = {}; Array.prototype.forEach.call(f.elements, function (el) { if (el.name && !((el.type === "radio" || el.type === "checkbox") && !el.checked)) d[el.name] = el.value; }); return d; }
      function clearMsgs() { Array.prototype.forEach.call(msgs, function (m) { m.className = "gv-lead-msg"; m.textContent = ""; }); }
      // Total en centavos: adultos a precio completo + cada niño según su tramo de edad (redondeo igual al del servidor, que es quien manda).
      // Precio por cantidad de personas (data-qty-table, panel: ej. 2x1): el total sale de la tabla.
      // Una tabla por opción (clave = índice de la opción; "" = producto sin opciones).
      var qtyAll = null; try { qtyAll = JSON.parse(f.getAttribute("data-qty-table") || "null"); } catch (e) { qtyAll = null; }
      function qtyNow() { if (!qtyAll) return null; var o = f.querySelector('input[name="option"]:checked'); return qtyAll[o ? o.value : ""] || null; }
      function calcTotal() {
        var n = Math.round(Number(paxEl.value)) || 0, qtyTab = qtyNow();
        if (qtyTab && qtyTab[n] != null) return qtyTab[n];
        if (!kidsOn) return unit * n;
        var a = Math.round(Number(adEl.value)) || 0, c = Math.round(Number(chEl.value)) || 0, t = unit * a, ag = getAges();
        for (var i = 0; i < c; i++) t += kidTiers.length && ag[i] !== null && ag[i] !== undefined ? Math.round(unit * kidPct(ag[i]) / 100) : unit;
        return t;
      }
      // "R$ 100 × 2 adultos + 1 niño gratis + 1 niño al 50%"
      function sumLine(n) {
        var qtyTab = qtyNow(); if (qtyTab && qtyTab[n] != null) return n + " " + (n === 1 ? L.person : L.people);
        if (!kidsOn) return money(unit / 100, cur) + " × " + n + " " + (n === 1 ? L.person : L.people);
        var a = Math.round(Number(adEl.value)) || 0, c = Math.round(Number(chEl.value)) || 0, parts = [money(unit / 100, cur) + " × " + a + " " + (a === 1 ? L.adultOne : L.adultMany)];
        if (c > 0) {
          if (!kidTiers.length) parts.push(c + " " + (c === 1 ? L.childOne : L.childMany));
          else {
            var by = {}, order = [], ag = getAges();
            if (kidTab) { for (var j = 0; j < c; j++) parts.push("1 " + L.childOne + (ag[j] === null || ag[j] === undefined ? "" : " (" + KL.n.replace("{n}", ag[j]) + ")")); }
            else {
            for (var i = 0; i < c; i++) { var ki = kInfo(ag[i]); if (!(ki.k in by)) { by[ki.k] = { n: 0, i: ki }; order.push(ki.k); } by[ki.k].n++; }
            order.forEach(function (k) { var g = by[k], pc = g.i.pc; parts.push(g.n + " " + (g.n === 1 ? L.childOne : L.childMany) + (pc === 0 ? " " + KL.free : g.i.fx ? " \u00d7 " + money(g.i.each / 100, cur) : pc < 100 ? " " + KL.at.replace("{p}", pc) : "")); });
            }
          }
        }
        return parts.join(" + ");
      }
      // Desglose del total: composición del precio del paquete (servicios − descuento) y cuánto paga cada grupo (adultos, niños por tramo de edad).
      function breakRows(n) {
        var rows = [], m = function (c) { return money(c / 100, cur); };
        if (BU && BU.comp && !optSel()) {
          BU.comp.forEach(function (c) { rows.push(["c", c.t + (c.o ? " \u00b7 " + c.o : ""), m(c.u)]); });
          if (BU.disc) rows.push(["d", L.bdDisc.replace("{p}", BU.disc), "\u2212" + m(BU.sum - unit)]);
          rows.push(["s", L.bdPer, m(unit)]);
        }
        // Precio por cantidad (transfer con valor total, 2x1…): un solo renglón con lo que vale para ese grupo. Multiplicar por persona daba un número distinto del total.
        var qt = qtyNow();
        if (qt && qt[n] != null) {
          var qa = kidsOn ? Math.round(Number(adEl.value)) || 0 : 0, qc = kidsOn ? Math.round(Number(chEl.value)) || 0 : 0;
          rows.push(["p", kidsOn ? qa + " " + (qa === 1 ? L.adultOne : L.adultMany) + (qc ? " + " + qc + " " + (qc === 1 ? L.childOne : L.childMany) : "") : n + " " + (n === 1 ? L.person : L.people), m(qt[n])]);
          return rows;
        }
        if (!kidsOn) { rows.push(["p", n + " " + (n === 1 ? L.person : L.people) + " \u00d7 " + m(unit), m(unit * n)]); return rows; }
        var a = Math.round(Number(adEl.value)) || 0, c = Math.round(Number(chEl.value)) || 0, ag = getAges(), by = {}, order = [];
        rows.push(["p", a + " " + (a === 1 ? L.adultOne : L.adultMany) + " \u00d7 " + m(unit), m(unit * a)]);
        if (kidTab) {
          for (var j = 0; j < c; j++) {
            var has = ag[j] !== null && ag[j] !== undefined, ea = has ? Math.round(unit * kidPct(ag[j]) / 100) : unit;
            rows.push(["p", "1 " + L.childOne + (has ? " (" + KL.n.replace("{n}", ag[j]) + ")" : "") + (ea === 0 ? " " + KL.free : " \u00d7 " + m(ea)), m(ea)]);
          }
          return rows;
        }
        for (var i = 0; i < c; i++) { var ki = kInfo(kidTiers.length ? ag[i] : null); if (!(ki.k in by)) { by[ki.k] = { n: 0, i: ki }; order.push(ki.k); } by[ki.k].n++; }
        order.forEach(function (kk) {
          var g = by[kk], k = g.n, pc = g.i.pc, each = g.i.each, lbl = k + " " + (k === 1 ? L.childOne : L.childMany);
          rows.push(["p", pc === 0 ? lbl + " " + KL.free : pc < 100 && !g.i.fx ? lbl + " " + KL.at.replace("{p}", pc) + " \u00d7 " + m(each) : lbl + " \u00d7 " + m(each), m(each * k)]);
        });
        return rows;
      }
      function updRecap() {
        if (!recapBox) return;
        var n = Math.round(Number(paxEl.value)) || 0, dv = dateEl ? dateEl.value : "", tot = unit && n >= 1 ? money(calcTotal() / 100, cur) : "";
        recapBox.querySelector('[data-rc="date"]').textContent = dv ? longDate(dv) : L.rcNoDate;
        var tm = timeEl ? timeEl.value : ""; recapBox.querySelector('[data-rc="time"]').textContent = tm ? tm + " h" : ""; recapBox.querySelector('[data-rc-row="time"]').hidden = !tm;
        recapBox.querySelector('[data-rc="pax"]').textContent = (n === 1 ? L.rcPax1 : L.rcPaxN.replace("{n}", n)) + (kidsDetail(collect()) ? " (" + kidsDetail(collect()) + ")" : "");
        recapBox.querySelector('[data-rc="total"]').textContent = tot;
        var ro = recapBox.querySelector('[data-rc="option"]'); if (ro) ro.textContent = optName();
        var ri = recapBox.querySelector('[data-rc="itin"]'); if (ri) { var il = itLines(itNow()); ri.textContent = il.join("\n"); recapBox.querySelector('[data-rc-row="itin"]').hidden = !il.length; }
        recapBox.querySelector('[data-rc-row="total"]').hidden = !tot;
      }
      function goStep(n, quiet) {
        step = n; clearMsgs(); msg = msgs[n - 1] || msgs[0];
        Array.prototype.forEach.call(panels, function (p) { p.hidden = Number(p.getAttribute("data-step")) !== n; });
        Array.prototype.forEach.call(stepItems, function (li) {
          var i = Number(li.getAttribute("data-stepi")), st = i < n ? "done" : i === n ? "now" : "todo";
          li.setAttribute("data-s", st);
          if (st === "now") li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
          li.querySelector("[data-sdot]").textContent = st === "done" ? "\u2713" : String(i);
        });
        if (n === 2) updRecap();
        var panel = f.querySelector('[data-step="' + n + '"]');
        emit(f, "step", { el: panel });
        if (quiet) return;
        panel.focus({ preventScroll: true });
        if (f.getBoundingClientRect().top < 0 && f.scrollIntoView) f.scrollIntoView({ block: "start", behavior: "smooth" });
      }
      // Paso 1: personas dentro del rango y, con calendario, una fecha elegida. Devuelve el elemento a enfocar si algo falla.
      function checkTrip(d) {
        var bad = null, pax = Number(d.pax);
        setErr(dateEl, ""); setErr(timeEl, "");
        if (!(pax >= PMIN && pax <= curMax)) { msg.className = "gv-lead-msg err"; msg.textContent = paxMsg(); bad = paxEl; }
        if (calApi && !String(d.date || "")) { setErr(dateEl, L.dateBad); bad = calBox; }
        if (calApi && timesBox && String(d.date || "") && !String(d.time || "")) { setErr(timeEl, L.timeBad); bad = timeList.querySelector("button:not([disabled])") || calBox; }
        // Paquete que combina servicios: el itinerario tiene que estar cargado y con horario en los servicios que lo piden.
        if (BU && calApi && String(d.date || "")) {
          itErrClear();
          if (!IT) { if (itErr) { itErr.textContent = L.itLoading; itErr.hidden = false; } bad = bad || calBox; }
          else for (var ii = 0; ii < IT.items.length; ii++) {
            var it = IT.items[ii];
            if (it.pick_time && !SEL[it.slug].time) {
              if (itErr) { itErr.textContent = L.itTime.replace("{t}", it.title); itErr.hidden = false; }
              var row = itList.querySelector('[data-slug="' + it.slug + '"]'); if (row) row.setAttribute("data-bad", "1");
              bad = itList.querySelector('[data-itt="' + it.slug + '"]') || bad || calBox; break;
            }
          }
        }
        // Con tarifa por edad hace falta la edad de cada niño (define cuánto paga cada uno).
        if (agesErr) { agesErr.hidden = true; agesErr.textContent = ""; }
        if (kidsOn && kidTiers.length && Math.round(Number(d.children)) > 0) {
          var ag = getAges(), miss = ag.indexOf(null);
          if (ag.length < Math.round(Number(d.children)) || miss >= 0) { if (agesErr) { agesErr.textContent = KL.agesBad; agesErr.hidden = false; } bad = agesList.querySelectorAll("select")[Math.max(0, miss)] || bad; }
        }
        return bad;
      }
      // Paso 2: nombre y, si se pide, un WhatsApp con código de área.
      function checkContact(d) {
        var bad = null, name = String(d.name || "").trim(), phone = String(d.phone || "").trim();
        setErr(nameEl, ""); setErr(phoneEl, "");
        if (phoneEl && phone.replace(/\D/g, "").length < 6) { setErr(phoneEl, L.phoneBad); bad = phoneEl; }
        if (!name) { setErr(nameEl, L.nameBad); bad = nameEl; }
        return bad;
      }
      function focusBad(bad) { if (!bad) return; if (bad === calBox) calApi.focus(); else bad.focus(); emit(f, "invalid", { field: bad }); }
      function goNext() {
        var bad = checkTrip(collect());
        if (bad) { focusBad(bad); return; }
        goStep(2);
        try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "gv_form_step", step: 2, item: f.getAttribute("data-package") || "" }); } catch (e) {}
      }
      var nextBtn = f.querySelector("[data-next-step]"), backBtn = f.querySelector("[data-back-step]"), editBtn = f.querySelector("[data-edit-step]");
      if (nextBtn) nextBtn.addEventListener("click", goNext);
      f.addEventListener("gv:gonext", function () { if (step === 1 && sentBox.hidden) goNext(); }); // la tarjeta de la ficha ya tiene fecha y personas
      [backBtn, editBtn].forEach(function (b) { if (b) b.addEventListener("click", function () { goStep(1); }); });

      // ---- Reserva pendiente (paquetes con reserva por fecha) ----
      var holdTimer = null, held = null, holdEnd = 0, pollTimer = null; // holdEnd = instante en que vence la retención; pollTimer = consulta de pago Pix
      var payBox = f.querySelector("[data-pay]"), payBtn = f.querySelector("[data-pay-btn]"), ps = f.querySelector("[data-psheet]"), mpBtn = f.querySelector("[data-mp-btn]"), mpNote = f.querySelector("[data-mp-note]"), trackEl = f.querySelector("[data-track]"), icsBtn = f.querySelector("[data-ics]"), lastBk = null; // held = { id, token } de la reserva pendiente que se está mostrando
      var bkBox = f.querySelector("[data-booking]"), refEl = f.querySelector("[data-ref]"), holdEl = f.querySelector("[data-hold]"), holdNote = f.querySelector("[data-hold-note]"), relBtn = f.querySelector("[data-release]");
      var submitBtn = f.querySelector('button[type="submit"]');
      function stopTimer() { if (holdTimer) { clearInterval(holdTimer); holdTimer = null; } }
      function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }
      function resetPay() { stopPoll(); if (trackEl) trackEl.hidden = true; if (icsBtn) icsBtn.hidden = true; if (payBox) { payBox.hidden = true; payBtn.hidden = false; payBtn.disabled = false; payBtn.classList.add("tw-btn--primary"); payBtn.classList.remove("tw-btn--line"); } if (mpBtn) { mpBtn.hidden = true; mpBtn.disabled = false; } if (mpNote) mpNote.hidden = true; }
      // Resumen de precio en vivo (solo paquetes con reserva por fecha y precio numérico: el formulario trae data-unit en centavos y data-cur).
      var sumBox = f.querySelector("[data-summary]"), unit = Number(f.getAttribute("data-unit")) || 0, cur = f.getAttribute("data-cur") || "BRL";
      // Opciones con precio del mismo producto (radios name="option" con data-unit en centavos): la elegida fija el precio por persona,
      // se suma al nombre del paquete en el resumen, en WhatsApp y en la reserva, y viaja al servidor (que recalcula el total).
      var optEls = f.querySelectorAll('input[name="option"]');
      function optSel() { for (var i = 0; i < optEls.length; i++) if (optEls[i].checked) return optEls[i]; return null; }
      function optName() { var o = optSel(); return o ? o.getAttribute("data-label") || "" : ""; }
      function pkgName() { var b = f.getAttribute("data-package") || "", o = optName(); return o ? b + " \u00b7 " + o : b; }
      function syncOpt() { var o = optSel(); if (o && f.hasAttribute("data-unit") && Number(o.getAttribute("data-unit")) > 0) { unit = Number(o.getAttribute("data-unit")); cur = o.getAttribute("data-cur") || cur; } }
      Array.prototype.forEach.call(optEls, function (o) { o.addEventListener("change", function () { syncOpt(); if (kidsOn) { scopeTiers(); renderAges(); } updSummary(); updRecap(); emit(f, "option", { name: optName() }); }); });
      // "Escolher" en la lista de opciones de la ficha: marca esa opción y vuelve al paso 1 del formulario (el enlace ya lleva a #pedir).
      Array.prototype.forEach.call(doc.querySelectorAll("[data-pick-option]"), function (a) {
        a.addEventListener("click", function () {
          var o = optEls[Number(a.getAttribute("data-pick-option"))]; if (!o) return;
          if (!sentBox.hidden) return;
          o.checked = true; o.dispatchEvent(new Event("change", { bubbles: true }));
          if (step !== 1) goStep(1, true);
          setTimeout(function () { try { o.focus({ preventScroll: true }); } catch (e) {} }, 350);
        });
      });
      syncOpt(); if (kidsOn) { scopeTiers(); renderAges(); }
      // Los precios de las opciones (y de los paseos sugeridos al final) van en la misma moneda que el total: antes el total salía en pesos
      // y las opciones en reales. Vuelven a reales si se elige Pix.
      function paintPrices() {
        var x = fxPay();
        Array.prototype.forEach.call(f.querySelectorAll(".gvo-p > *, [data-after] small"), function (t) {
          if (t.__gvO === undefined) t.__gvO = t.textContent;
          var v = x ? t.__gvO.replace(/R\$\s?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/g, function (m, a) { return money(Number(a.replace(/\./g, "").replace(",", ".")), "BRL"); }) : t.__gvO;
          if (t.textContent !== v) t.textContent = v;
        });
      }
      function updSummary() {
        syncVia(); paintPrices();
        var sl = f.querySelector("[data-submit-l]"), online0 = calApi && f.getAttribute("data-paymode") === "pix";
        if (sl && online0) sl.textContent = fxPay() ? X.goMp : X.goPix;
        if (!sumBox || !unit) return;
        var n = Math.round(Number(paxEl.value)), dEl = f.querySelector('input[name="date"]'), dv = dEl ? dEl.value : "";
        if (!(n >= 1)) { sumBox.hidden = true; return; }
        var br = sumBox.querySelector("[data-sum-break]"), rows = breakRows(n);
        sumBox.querySelector("[data-sum-line]").textContent = br ? "" : sumLine(n);
        if (br) { br.textContent = ""; rows.forEach(function (r) { var w = doc.createElement("div"), dt = doc.createElement("dt"), ddd = doc.createElement("dd"); w.className = "gvb-" + r[0]; dt.textContent = r[1]; ddd.textContent = r[2]; w.appendChild(dt); w.appendChild(ddd); br.appendChild(w); }); br.hidden = !rows.length; }
        sumBox.querySelector("[data-sum-date]").textContent = dv ? (BU ? L.sumStart.replace("{d}", whenOf({ date: dv })) : whenOf({ date: dv, time: timeEl ? timeEl.value : "" })) : L.sumPickDate;
        sumBox.querySelector("[data-sum-label]").textContent = L.sumTotal;
        sumBox.querySelector("[data-sum-total]").textContent = money(calcTotal() / 100, cur);
        Array.prototype.forEach.call(f.querySelectorAll("[data-ft-total]"), function (t) { t.textContent = money(calcTotal() / 100, cur); });
        sumBox.querySelector("[data-sum-note]").textContent = f.getAttribute("data-paymode") === "pix" ? (fxPay() ? L.sumNoteMp : L.sumNotePix + approx(calcTotal() / 100, cur)) : L.sumNote;
        // El texto bajo "Reservar mi lugar" sale del servidor (dice Pix): si se paga en pesos con Mercado Pago, se cambia acá.
        var lg = f.querySelector("[data-legal]");
        if (lg) { if (!lg.__gvO) lg.__gvO = lg.textContent; lg.textContent = f.getAttribute("data-paymode") === "pix" && fxPay() ? L.legalMp : lg.__gvO; }
        var pk = sumBox.querySelector("[data-sum-pkg]"); if (pk) pk.textContent = pkgName();
        var hd = sumBox.querySelector("[data-sum-hold]"); if (hd) hd.textContent = L.sumHold.replace("{n}", f.getAttribute("data-hold-min") || 20);
        sumBox.hidden = false;
      }
      f.addEventListener("click", function () { setTimeout(updSummary, 0); });
      doc.addEventListener("gv-fx", function () { try { updSummary(); } catch (e) {} });
      f.addEventListener("input", updSummary);
      updSummary();
      // Pasos de la reserva: stage 2 = guardado, falta pagar/confirmar; stage 4 = todo completo.
      function setTrack(stage, withPix) {
        if (!trackEl) return;
        var labels = [L.trSaved, withPix ? (withPix === "mp" ? L.trPayMp : L.trPay) : L.trWa, L.trDone];
        Array.prototype.forEach.call(trackEl.querySelectorAll("[data-tstep]"), function (li, i) {
          var st = i + 1 < stage ? "done" : i + 1 === stage ? "now" : "todo";
          li.setAttribute("data-s", st);
          li.querySelector("[data-tdot]").textContent = st === "done" ? "\u2713" : String(i + 1);
          li.querySelector("[data-tlabel]").textContent = labels[i];
        });
        trackEl.hidden = false;
      }
      // Evento de calendario (.ics, todo el día) para guardar la salida en el teléfono.
      function icsUrl(b) {
        var esc = function (t) { return String(t).replace(/([,;\\])/g, "\\$1"); }, y = +b.d.date.slice(0, 4), m = +b.d.date.slice(5, 7), dd = +b.d.date.slice(8, 10), nx = new Date(Date.UTC(y, m - 1, dd + 1));
        var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Reserva//" + location.hostname, "BEGIN:VEVENT", "UID:reserva-" + b.j.id + "@" + location.hostname,
          "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""), "DTSTART;VALUE=DATE:" + b.d.date.replace(/-/g, ""), "DTEND;VALUE=DATE:" + nx.getUTCFullYear() + pad(nx.getUTCMonth() + 1) + pad(nx.getUTCDate()),
          "SUMMARY:" + esc(b.pkg), "DESCRIPTION:" + esc("#" + b.j.id + " \u00b7 " + b.j.pax + " " + (b.j.pax === 1 ? L.person : L.people)), "END:VEVENT", "END:VCALENDAR"];
        return URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
      }
      function mmss(sec) { return Math.floor(sec / 60) + ":" + pad(sec % 60); }
      function money0(n, cur) { try { return new Intl.NumberFormat(cur === "ARS" ? "es-AR" : LOC, cur === "ARS" ? { style: "currency", currency: cur, maximumFractionDigits: 0 } : { style: "currency", currency: cur, currencyDisplay: cur === "BRL" ? "narrowSymbol" : "symbol" }).format(n).replace(/^R\$(?=\d)/, "R$ "); } catch (e) { return cur + " " + n; } }
      // Monedas por país (moneda.js): quien ve pesos y puede pagar en pesos (Mercado Pago) ve el formulario en pesos, con el mismo
      // redondeo que el cobro (hacia arriba al peso). Si no hay cobro en pesos, sigue en reales (paga con Pix) con el aproximado al lado.
      // Con la forma de pago a la vista manda lo que eligió el cliente: así un brasileño con internet argentina también puede pagar con Pix.
      var viaBox = f.querySelector("[data-payvia]"), viaTouched = false;
      function via() { var r = viaBox && !viaBox.hidden ? viaBox.querySelector("input:checked") : null; return r ? r.value : ""; }
      function syncVia() {
        if (!viaBox) return;
        var x = window.__GVFX, can = !!(x && x.mp && x.rates && x.rates.ARS > 0);
        viaBox.hidden = !can || (G.lang === "es" && x.cur === "ARS"); // en español y en pesos (Argentina) solo Mercado Pago
        if (!viaTouched) { var r = viaBox.querySelector('input[value="' + (x && x.cur === "ARS" ? "mp" : "pix") + '"]'); if (r) r.checked = true; }
      }
      // El clic llega antes que "input" y "change": si se marcara recién en "change", el resumen se recalculaba antes y pisaba la elección.
      if (viaBox) { viaBox.addEventListener("click", function () { viaTouched = true; }, true); viaBox.addEventListener("change", function () { viaTouched = true; updSummary(); updRecap(); }); }
      function fxPay() { var x = window.__GVFX, v = via(); return x && x.mp && x.rates && x.rates.ARS > 0 && (v ? v === "mp" : x.cur === "ARS") ? x : null; }
      function money(n, cur) { var x = fxPay(); return x && cur === "BRL" ? money0(Math.ceil(n * x.rates.ARS), "ARS") : money0(n, cur); }
      function approx(n, cur) { var x = window.__GVFX; if (!x || fxPay() || cur !== "BRL" || !x.rates || x.cur === "BRL" || !(x.rates[x.cur] > 0)) return ""; return " (\u2248 " + money0(Math.ceil(n * x.rates[x.cur]), x.cur).replace(/^\$(?=\s?\d)/, x.cur === "USD" ? "US$" : "$") + ")"; }
      // Detalle de la reserva en la confirmación (fecha larga, personas, total, referencia) y el paso siguiente.
      var detBox = f.querySelector("[data-detail]"), nextEl = f.querySelector("[data-next]");
      function hideDetail() { if (detBox) detBox.hidden = true; if (nextEl) nextEl.hidden = true; }
      function longDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); if (!m) return ""; try { return new Intl.DateTimeFormat(LOC, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))); } catch (e) { return niceDate(iso); } }
      function fillDetail(j, d, pkg, next) {
        if (!detBox) return;
        var labels = { pkg: L.dPkg, date: L.dDate, time: L.dTime, pax: L.dPax, total: L.dTotal, ref: L.dRef };
        labels.itin = L.dItin;
        var vals = { itin: itLines(j.itin).join("\n"), pkg: pkg, date: longDate(d.date), time: (j.time || d.time) ? (j.time || d.time) + " h" : "", pax: j.pax + " " + (j.pax === 1 ? L.person : L.people) + (kidsDetail(d) ? " (" + kidsDetail(d) + ")" : ""), total: Number(j.total) > 0 ? money(j.total, j.currency) : "", ref: "#" + j.id };
        Object.keys(vals).forEach(function (k) {
          var dl = detBox.querySelector('[data-dl="' + k + '"]'), dv = detBox.querySelector('[data-dv="' + k + '"]');
          if (dl) dl.textContent = labels[k];
          if (dv) dv.textContent = vals[k];
        });
        var timeRow = detBox.querySelector('[data-dv="time"]'); if (timeRow && timeRow.parentNode) timeRow.parentNode.hidden = !vals.time;
        var itRow = detBox.querySelector('[data-dv="itin"]'); if (itRow && itRow.parentNode) itRow.parentNode.hidden = !vals.itin;
        var totRow = detBox.querySelector('[data-dv="total"]');
        if (totRow && totRow.parentNode) totRow.parentNode.hidden = !vals.total;
        if (nextEl) { nextEl.textContent = next || ""; nextEl.hidden = !next; }
        detBox.hidden = false;
      }
      var afterBox = f.querySelector("[data-after]");
      function showSent(title, body, waHref) {
        hideDetail(); if (afterBox) afterBox.hidden = true;
        sentBox.querySelector("[data-sent-title]").textContent = title;
        sentBox.querySelector("[data-sent-body]").textContent = body;
        var again = sentBox.querySelector("[data-wa-again]");
        if (G.wa && waHref) { again.setAttribute("href", waHref); again.hidden = false; } else again.hidden = true;
        fields.hidden = true; sentBox.hidden = false;
        emit(f, "sent");
        sentBox.focus({ preventScroll: true });
        if (sentBox.scrollIntoView) sentBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
      function bookFail(j, status, d) {
        var code = j && j.code, m = L.bkErr, t = d && d.time;
        if (code === "full" || code === "unavailable" || code === "off" || code === "pax" || code === "time" || code === "item_full" || code === "itin" || code === "itin_time") goStep(1, true);
        if (code === "full") m = t ? (j.left > 0 ? L.fullTimeLeft.replace("{n}", j.left).replace("{t}", t) : L.fullTimeNo.replace("{t}", t)) : (j.left > 0 ? L.fullLeft.replace("{n}", j.left) : L.fullNo);
        else if (code === "unavailable" || code === "off") m = t ? L.timeGone : L.bkGone;
        else if (code === "time") m = L.timeBad;
        else if (code === "limit") m = L.bkLimit; else if (code === "rate" || status === 429) m = L.bkRate;
        else if (code === "pax") m = paxMsg();
        else if (code === "item_full") m = L.itFull.replace("{t}", j.item || "").replace("{d}", shortDay(j.day) + (j.time ? " " + j.time : ""));
        else if (code === "itin" || code === "itin_time") m = L.itGen;
        msg.className = "gv-lead-msg err"; msg.textContent = m;
        // Si el día se llenó o cambió, se actualiza el calendario para no volver a ofrecerlo.
        if (code === "full" || code === "unavailable" || code === "item_full") calApi.refresh(null, true); // recarga horarios y días; el día elegido se conserva si sigue abierto
      }
      // Mensaje de WhatsApp: después de los datos de la reserva van el itinerario (paquetes que combinan servicios) y el total.
      function waPlus(text, j) {
        var add = [], lines = itLines(j && j.itin);
        if (lines.length) add.push(L.waItin + "\n" + lines.join("\n"));
        if (j && Number(j.total) > 0) add.push(L.waTotal.replace("{t}", money(j.total, j.currency)));
        var i = text.indexOf("\n\n");
        return add.length ? (i < 0 ? text + "\n" + add.join("\n") : text.slice(0, i) + "\n" + add.join("\n") + text.slice(i)) : text;
      }
      function booked(j, d, name, pkg, restored) {
        held = { id: j.id, token: j.token };
        holdEnd = Date.now() + (Number(j.expires_in) || 0) * 1000; lastBk = { j: j, d: d, name: name, pkg: pkg }; var total = Number(j.total) > 0 ? L.bkTotal.replace("{total}", money(j.total, j.currency)) : "";
        refEl.textContent = nPax(L.bkRef.replace("{id}", j.id).replace("{date}", whenOf(d, j)), j.pax, d) + total;
        holdNote.textContent = L.bkNote; relBtn.textContent = L.bkRelease; relBtn.hidden = false; bkBox.hidden = false;
        function tick() {
          var left = Math.max(0, Math.round((holdEnd - Date.now()) / 1000));
          if (left > 0) { holdEl.textContent = L.bkHold.replace("{t}", mmss(left)); if (ps) psQ("[data-ps-timer]").textContent = L.psValid.replace("{t}", mmss(left)); return; }
          stopTimer();
          // Quien paga en el último segundo no puede leer "venció": se pregunta una vez más antes de decirlo.
          // La reserva sigue guardada en el navegador (pendSave): si el pago se confirma más tarde, al volver a la ficha lo ve.
          var h = held; if (!h) return;
          bookStatus(h).then(function (s) { if (held === h) { if (s && s.paid) paid(); else over(); } }, function () { if (held === h) over(); });
        }
        function over() {
          held = null; resetPay(); if (nextEl) nextEl.hidden = true;
          if (ps && !ps.hidden && psState !== "done") psShow("over");
          holdEl.textContent = L.bkOver; holdNote.textContent = L.bkOverNote; relBtn.hidden = true;
          sentBox.querySelector("[data-wa-again]").hidden = true;
          if (calApi) calApi.refresh();
        }
        stopTimer(); tick(); holdTimer = setInterval(tick, 1000);
        var wa = waUrl(waPlus(nPax(L.bkWa.replace("{id}", j.id).replace("{pkg}", pkg).replace("{date}", whenOf(d, j)), j.pax, d).replace("{name}", name), j));
        // Pago online: Pix (reales) y, en la ficha en español, Mercado Pago Argentina (pesos; j.mp = monto en pesos) como opción principal.
        var mp = Number(j.mp) > 0 && mpBtn, online = j.pay === "pix" || mp;
        resetPay(); if (online && payBox) {
          payBox.hidden = false; payBtn.querySelector("span").textContent = L.payPix;
          // Quien paga en pesos no ve el Pix (es para pagar en reales).
          if (j.pay !== "pix" || (mp && fxPay())) payBtn.hidden = true;
          if (mp) { mpBtn.hidden = false; mpBtn.querySelector("span").textContent = L.payMp.replace("{t}", money(j.mp, "ARS")); if (mpNote) mpNote.hidden = false; payBtn.classList.remove("tw-btn--primary"); payBtn.classList.add("tw-btn--line"); }
        }
        showSent(L.bkTitle, mp ? L.bkBodyMp : online ? L.bkBodyPay : L.bkBody, wa);
        fillDetail(j, d, pkg, mp ? L.nextMp : online ? L.nextPix : L.nextWa);
        if (!online && afterBox) afterBox.hidden = false; // sin pago pendiente ya se puede ofrecer otro paseo
        setTrack(2, online && mp && (fxPay() || j.pay !== "pix") ? "mp" : online);
        if (!restored) try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "gv_lead_form", item: pkg }, { event: "gv_booking_pending", item: pkg, value: j.total, currency: j.currency }); if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { method: "booking", item_name: pkg }); if (typeof window.fbq === "function") window.fbq("track", "InitiateCheckout", { content_ids: window.__GVP && window.__GVP.id ? [window.__GVP.id] : [], content_type: "product", content_name: pkg, value: j.total, currency: j.currency }); } catch (e) {}
        calApi.refresh();
        // Pix: se guarda la reserva en este celular (si la página se recarga al volver de la app del banco, se retoma) y se abre la ventana de pago.
        if (j.pay === "pix" && !mp) { pendSave({ j: j, d: d, name: name, pkg: pkg }); if (ps) startPix(); }
      }
      // Segunda reserva en la misma visita: nombre, WhatsApp y personas ya cargados. Solo en esta pestaña (se borra al cerrarla).
      // Si viajan niños no se completan las personas: hay que indicar la edad de cada uno.
      function recordar(name, phone, pax) {
        try { sessionStorage.setItem("gv-viajero", JSON.stringify({ n: name, t: phone, p: kidsOn && Number(chEl.value) > 0 ? 0 : pax })); } catch (e) {}
      }
      function precargar() {
        var v = null; try { v = JSON.parse(sessionStorage.getItem("gv-viajero") || "null"); } catch (e) { v = null; }
        if (!v) return;
        if (nameEl && !nameEl.value) nameEl.value = v.n || "";
        if (phoneEl && !phoneEl.value) phoneEl.value = v.t || "";
        if (!(v.p > 0)) return;
        if (kidsOn) adEl.value = v.p; else paxEl.value = v.p;
        clampPax(); syncPax(); updSummary();
        // La tarjeta de la ficha tiene su propio contador y manda al abrir la reserva: se lleva al mismo número con sus botones.
        var out = doc.querySelector("[data-q] [data-q-n]"), n = Number(kidsOn ? adEl.value : paxEl.value);
        for (var i = 0; out && i < 30 && Number(out.textContent) !== n; i++) {
          var b = doc.querySelector('[data-q] [data-q-pax="' + (Number(out.textContent) < n ? 1 : -1) + '"]');
          if (!b || b.disabled) break; b.click();
        }
      }
      function book(d, name, phone, pax, pkg) {
        var pv = via();
        if (submitBtn) submitBtn.disabled = true;
        msg.className = "gv-lead-msg"; msg.textContent = L.bkSending;
        fetch("/api/book", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: G.lang, cur: pv ? (pv === "mp" ? "ARS" : "BRL") : window.__GVFX ? window.__GVFX.cur : "", slug: f.getAttribute("data-slug") || "", date: d.date, time: d.time || "", option: d.option !== undefined ? d.option : "", plan: BU && IT ? JSON.parse(planEl.value || "[]") : undefined, pax: pax, adults: kidsOn ? Number(d.adults) : undefined, children: kidsOn ? Number(d.children) : undefined, ages: kidsOn && kidTiers.length ? getAges().filter(function (x) { return x !== null; }) : undefined, name: name, phone: phone, message: String(d.message || "").trim(), page: location.pathname, website: d.website || "" }) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
          .then(function (x) {
            if (submitBtn) submitBtn.disabled = false; msg.textContent = "";
            if (pv === "pix" && x.j && x.j.pay === "pix") x.j.mp = 0; // eligió Pix: se abre el Pix directo, sin ofrecer Mercado Pago
            if (x.r.ok && x.j && x.j.ok && x.j.id) { recordar(name, phone, pax); booked(x.j, d, name, pkg); }
            else if (x.r.status >= 500) consultFallback(d, name, phone, pax, pkg);
            else bookFail(x.j, x.r.status, d);
          })
          .catch(function () { if (submitBtn) submitBtn.disabled = false; msg.textContent = ""; consultFallback(d, name, phone, pax, pkg); });
      }
      // Si el servidor de reservas no responde, nunca se pierde la venta: se arma el mensaje de WhatsApp de siempre (el cliente lo envía con un toque).
      function consultFallback(d, name, phone, pax, pkg) {
        var text = "*" + L.hello + " " + pkg + "*\n*" + L.name + ":* " + name + "\n*" + L.phone + ":* " + phone + "\n*" + L.date + ":* " + whenOf(d) + "\n*" + L.pax + ":* " + pax + (kidsDetail(d) ? " (" + kidsDetail(d) + ")" : "");
        sentBox.querySelector("[data-booking]").hidden = true; relBtn.hidden = true; if (trackEl) trackEl.hidden = true;
        showSent(L.sentTitle, L.sentBody, waUrl(text));
      }

      // ---- Cobro con Pix (fase 3): crea el código, lo muestra (QR + copia e cola) y consulta el pago hasta que se confirme ----
      // Botón para descargar el voucher (página imprimible) con el enlace privado de la reserva.
      function addVoucher(b) {
        var a = document.createElement("a");
        a.href = "/api/book/voucher?id=" + encodeURIComponent(b.j.id) + "&token=" + encodeURIComponent(b.j.token);
        a.target = "_blank"; a.rel = "noopener"; a.className = "gv-voucher"; a.textContent = L.voucher;
        a.style.cssText = "display:inline-block;margin-top:14px;font-weight:600;color:inherit;text-decoration:underline";
        sentBox.appendChild(a);
      }
      function paid(restored) {
        var b = lastBk, wasHeld = held; stopTimer(); resetPay(); held = null; bkBox.hidden = true; relBtn.hidden = true;
        showSent(L.paidTitle, L.paidBody, b ? waUrl(waPlus(nPax(L.paidWa.replace("{id}", b.j.id).replace("{pkg}", b.pkg).replace("{date}", whenOf(b.d, b.j)), b.j.pax, b.d).replace("{name}", b.name), b.j)) : "");
        if (b && b.j.token && b.j.id) addVoucher(b);
        if (b) fillDetail(b.j, b.d, b.pkg, L.nextPaid);
        if (afterBox) afterBox.hidden = false;
        emit(f, "paid");
        setTrack(4, true);
        if (icsBtn && b) { icsBtn.href = icsUrl(b); icsBtn.setAttribute("download", "reserva-" + b.j.id + ".ics"); icsBtn.querySelector("span").textContent = L.icsBtn; icsBtn.hidden = false; }
        if (!restored) try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "gv_booking_paid", item: b && b.pkg, value: b && b.j.total, currency: b && b.j.currency }); if (typeof window.gtag === "function" && b) window.gtag("event", "purchase", { transaction_id: String(b.j.id), value: b.j.total, currency: b.j.currency, items: [{ item_name: b.pkg }] }); if (typeof window.fbq === "function" && b) window.fbq("track", "Purchase", { content_ids: window.__GVP && window.__GVP.id ? [window.__GVP.id] : [], content_type: "product", content_name: b.pkg, value: b.j.total, currency: b.j.currency }, { eventID: "gv-" + b.j.id }); } catch (e) {}
        if (calApi) calApi.refresh();
        if (b && wasHeld) pendSave(b, true);
        if (ps && b) psPaid(b);
      }
      // Estado de una reserva. Resuelve null si el servidor no pudo contestar y { status: "no" } si esa reserva ya no existe.
      function bookStatus(b) {
        return fetch("/api/book/status?id=" + encodeURIComponent(b.id) + "&token=" + encodeURIComponent(b.token), { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : r.status === 404 || r.status === 400 ? { status: "no" } : null; });
      }
      // Consulta el estado del pago. La ficha pregunta cada 5 s y, además, apenas el cliente vuelve de la app del banco (visibilitychange).
      function checkPaid() {
        if (!held) return;
        bookStatus(held)
          .then(function (j) { if (!j || !held) return; if (j.paid) paid(); else if (j.status === "vencida" || j.status === "cancelada") { stopPoll(); holdEnd = Date.now(); } })
          .catch(function () {});
      }
      function poll() {
        stopPoll(); var n = 0;
        pollTimer = setInterval(function () { if (!held || ++n > 400) { stopPoll(); return; } checkPaid(); }, 5000);
      }
      doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "visible" && pollTimer) checkPaid(); });
      if (payBtn) payBtn.addEventListener("click", function () { if (held) startPix(); });

      // ---- Ventana de pago Pix (fase 3) ----
      // Se abre sola al reservar. En el celular el botón principal es "Copiar código Pix" (el QR no sirve en la misma pantalla) y el QR
      // queda a un toque; en la computadora el QR va primero. Estados: load → main → done (pagado) / over (venció) / err.
      var psState = "", psFocus = null, psCode = "", PEND = "gv_pix_pend";
      var isPhone = !(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
      function psQ(sel) { return ps.querySelector(sel); }
      function rich(el, text) { // **negrita** sin innerHTML
        el.textContent = "";
        String(text).split("**").forEach(function (part, i) { if (!part) return; if (i % 2) { var b = doc.createElement("b"); b.textContent = part; el.appendChild(b); } else el.appendChild(doc.createTextNode(part)); });
      }
      function psShow(state) { psState = state; ["load", "main", "done", "over", "err"].forEach(function (k) { psQ("[data-ps-" + k + "]").hidden = k !== state; }); }
      function psOpen() {
        if (!ps.hidden) return;
        psFocus = doc.activeElement; ps.hidden = false; doc.documentElement.classList.add("gv-ps-lock");
        void ps.offsetWidth; ps.classList.add("is-open");
        try { psQ("[data-ps-card]").focus({ preventScroll: true }); } catch (e) {}
      }
      function psClose() {
        if (ps.hidden) return;
        ps.classList.remove("is-open"); doc.documentElement.classList.remove("gv-ps-lock");
        setTimeout(function () { if (!ps.classList.contains("is-open")) ps.hidden = true; }, 260);
        if (psFocus && psFocus.focus) try { psFocus.focus({ preventScroll: true }); } catch (e) {}
        if (psState === "over") { var ag = f.querySelector("[data-again]"); if (ag) ag.click(); }
      }
      function psSummary(b) {
        psQ("[data-ps-pkg]").textContent = b.pkg;
        psQ("[data-ps-when]").textContent = whenOf(b.d, b.j) + " \u00b7 " + b.j.pax + " " + (b.j.pax === 1 ? L.person : L.people);
        psQ("[data-ps-amt]").textContent = Number(b.j.total) > 0 ? money(b.j.total, b.j.currency) : "";
      }
      function psQrShow(on) {
        psQ("[data-ps-qrbox]").hidden = !on || !psQ("[data-ps-qr]").getAttribute("src");
        var t = psQ("[data-ps-qrtoggle]"); t.textContent = isPhone && psQ("[data-ps-qr]").getAttribute("src") ? (on ? L.psQrHide : L.psQrShow) : "";
      }
      function psSteps() {
        var ol = psQ("[data-ps-steps]"); ol.textContent = "";
        (isPhone ? [L.psM1, L.psM2, L.psM3] : [L.psD1, L.psD2, L.psD3]).forEach(function (t) { var li = doc.createElement("li"), sp = doc.createElement("span"); rich(sp, t); li.appendChild(sp); ol.appendChild(li); });
      }
      function startPix() {
        if (!held || !ps || !lastBk) return;
        var h = held, b = lastBk;
        psQ("[data-ps-kick]").textContent = L.psKick;
        psQ("[data-ps-ltext]").textContent = L.psLoad; psShow("load"); psOpen();
        fetch("/api/book/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: h.id, token: h.token }) })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (j) {
            if (!held || held.id !== h.id) return;
            if (j && j.paid) { paid(); return; }
            if (j && !j.ok && j.code === "expired") { holdEnd = Date.now(); return; }
            if (!j || !j.ok || !j.code) { psErr(); return; }
            if (j.expires_in) { holdEnd = Date.now() + j.expires_in * 1000; pendSave(b); }
            psCode = j.code;
            psQ("[data-ps-title]").textContent = L.psTitle; psSummary(b);
            var qr = psQ("[data-ps-qr]"); if (j.qr) qr.setAttribute("src", "data:image/png;base64," + j.qr); else qr.removeAttribute("src");
            psQrShow(!isPhone);
            var cp = psQ("[data-ps-copy]"); cp.classList.remove("is-done"); cp.classList.toggle("tw-btn--primary", isPhone); cp.classList.toggle("tw-btn--line", !isPhone);
            cp.querySelector("span").textContent = L.payCopy;
            psQ("[data-ps-code]").textContent = psCode;
            psSteps();
            var pe = psQ("[data-ps-payee]"); if (j.payee) { rich(pe.querySelector("span"), L.psPayee.replace("{p}", j.payee).replace("{b}", G.brand || "")); pe.hidden = false; } else pe.hidden = true;
            psQ("[data-ps-live]").textContent = isPhone ? L.psWait : L.psWaitD;
            var left = Math.max(0, Math.round((holdEnd - Date.now()) / 1000)); psQ("[data-ps-timer]").textContent = L.psValid.replace("{t}", mmss(left));
            var wa = psQ("[data-ps-wa]"); if (G.wa) { wa.textContent = L.psHelp; wa.setAttribute("href", waUrl(waPlus(nPax(L.bkWa.replace("{id}", b.j.id).replace("{pkg}", b.pkg).replace("{date}", whenOf(b.d, b.j)), b.j.pax, b.d).replace("{name}", b.name), b.j))); } else wa.textContent = "";
            psQ("[data-ps-ics]").hidden = true;
            psShow("main"); poll();
          })
          .catch(psErr);
      }
      function psErr() {
        var b = lastBk;
        psQ("[data-ps-etitle]").textContent = L.psErrT; psQ("[data-ps-ebody]").textContent = L.psErrB;
        psQ("[data-ps-retry] span").textContent = L.psRetry;
        var ew = psQ("[data-ps-ewa]"); if (G.wa && b) { ew.querySelector("span").textContent = L.psWaBtn; ew.setAttribute("href", waUrl(waPlus(nPax(L.bkWa.replace("{id}", b.j.id).replace("{pkg}", b.pkg).replace("{date}", whenOf(b.d, b.j)), b.j.pax, b.d).replace("{name}", b.name), b.j))); ew.hidden = false; } else ew.hidden = true;
        psShow("err");
      }
      function psPaid(b) {
        psQ("[data-ps-kick]").textContent = L.psKick;
        psQ("[data-ps-dtitle]").textContent = L.psPaidT;
        psQ("[data-ps-dbody]").textContent = L.psPaidB.replace("{id}", b.j.id);
        var v = psQ("[data-ps-voucher]"); v.setAttribute("href", "/api/book/voucher?id=" + encodeURIComponent(b.j.id) + "&token=" + encodeURIComponent(b.j.token)); v.querySelector("span").textContent = L.voucher;
        var ic = psQ("[data-ps-ics]"); if (b.d && b.d.date) { ic.href = icsUrl(b); ic.setAttribute("download", "reserva-" + b.j.id + ".ics"); ic.querySelector("span").textContent = L.icsBtn; ic.hidden = false; } else ic.hidden = true;
        psQ("[data-ps-done] [data-ps-close]").textContent = L.psClose;
        psShow("done"); psOpen();
      }
      function psCopy() {
        var cp = psQ("[data-ps-copy]"), codeEl = psQ("[data-ps-code]");
        var done = function () {
          cp.classList.add("is-done"); cp.querySelector("span").textContent = L.payCopied;
          psQ("[data-ps-live]").textContent = L.psCopiedWait;
          setTimeout(function () { cp.classList.remove("is-done"); cp.querySelector("span").textContent = L.payCopy; }, 2600);
        };
        var pick = function () { try { var rg = doc.createRange(); rg.selectNodeContents(codeEl); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rg); return doc.execCommand("copy"); } catch (e) { return false; } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(psCode).then(done, function () { if (pick()) done(); });
        else if (pick()) done();
      }
      if (ps) {
        doc.body.appendChild(ps); // fuera del formulario: position:fixed no depende de las animaciones de la ficha
        Array.prototype.forEach.call(ps.querySelectorAll("[data-ps-close]"), function (el) { el.addEventListener("click", psClose); });
        doc.addEventListener("keydown", function (e) {
          if (ps.hidden) return;
          if (e.key === "Escape") { psClose(); return; }
          // Ventana modal: Tab no sale de la ventana de pago (vuelve al primer o al último control visible).
          if (e.key !== "Tab") return;
          var els = Array.prototype.filter.call(ps.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])"), function (el) { return el.offsetParent !== null && !el.disabled; });
          if (!els.length) return;
          var first = els[0], last = els[els.length - 1], act = doc.activeElement;
          if (e.shiftKey && (act === first || !ps.contains(act))) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && (act === last || !ps.contains(act))) { e.preventDefault(); first.focus(); }
        });
        psQ("[data-ps-copy]").addEventListener("click", psCopy);
        psQ("[data-ps-qrtoggle]").addEventListener("click", function () { psQrShow(psQ("[data-ps-qrbox]").hidden); });
        psQ("[data-ps-retry]").addEventListener("click", startPix);
        psQ("[data-ps-again]").addEventListener("click", psClose);
      }
      // Reserva Pix pendiente guardada en este navegador: solo id + token de la reserva y lo necesario para volver a mostrarla.
      function pendSave(b, isPaid) {
        try { localStorage.setItem(PEND, JSON.stringify({ slug: f.getAttribute("data-slug") || "", until: isPaid ? Date.now() + 30 * 60e3 : holdEnd + 24 * 3600e3, paid: !!isPaid, b: b })); } catch (e) {}
      }
      function pendClear() { try { localStorage.removeItem(PEND); } catch (e) {} }
      function pendResume() {
        var sv = null; try { sv = JSON.parse(localStorage.getItem(PEND) || "null"); } catch (e) { sv = null; }
        if (!sv || !sv.b || !sv.b.j || !sv.b.j.id || !sv.b.j.token || sv.slug !== (f.getAttribute("data-slug") || "")) return;
        if (!(sv.until > Date.now())) { pendClear(); return; }
        var b = sv.b;
        bookStatus(b.j)
          .then(function (j) {
            if (!j) return; // el servidor no contestó: se vuelve a mirar en la próxima visita
            if (j.paid) { lastBk = b; held = { id: b.j.id, token: b.j.token }; paid(!!sv.paid); if (sv.paid) pendClear(); return; } // si se pagó mientras la página estaba cerrada, la compra se mide igual (una vez)
            if (j.status === "cancelada" || j.status === "no") { pendClear(); return; }
            if (j.status !== "pendiente" || !(j.left > 0)) return; // venció: se guarda un día por si el pago se confirma tarde
            var jj = {}; for (var k in b.j) jj[k] = b.j[k]; jj.expires_in = j.left;
            booked(jj, b.d, b.name, b.pkg, true);
          })
          .catch(function () {});
      }
      // Mercado Pago Argentina: el pago se abre en otra pestaña (la ventana se abre en el mismo toque, si no el navegador la bloquea)
      // y esta página sigue consultando el estado hasta que se confirme.
      if (mpBtn) mpBtn.addEventListener("click", function () {
        if (!held) return;
        var h = held, w = null, label = mpBtn.querySelector("span").textContent;
        try { w = window.open("", "_blank"); } catch (e) { w = null; }
        mpBtn.disabled = true; mpBtn.querySelector("span").textContent = L.mpBusy;
        fetch("/api/book/mp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: h.id, token: h.token }) })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (j) {
            mpBtn.disabled = false; mpBtn.querySelector("span").textContent = label;
            if (j && j.paid) { if (w) w.close(); paid(); return; }
            if (!j || !j.ok || !j.url || !/^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.ar)?\//.test(j.url)) { if (w) w.close(); holdNote.textContent = L.mpErr; return; }
            if (j.expires_in) holdEnd = Date.now() + j.expires_in * 1000;
            holdNote.textContent = L.mpWait; poll();
            if (w) w.location.href = j.url; else window.location.href = j.url;
          })
          .catch(function () { if (w) w.close(); mpBtn.disabled = false; mpBtn.querySelector("span").textContent = label; holdNote.textContent = L.mpErr; });
      });
      if (relBtn) relBtn.addEventListener("click", function () {
        if (!held) return;
        var h = held; relBtn.disabled = true;
        fetch("/api/book/cancel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: h.id, token: h.token }) })
          .then(function (r) { return r.json(); }).catch(function () { return {}; })
          .then(function (j) {
            relBtn.disabled = false;
            if (held !== h) return; // venció o se pagó mientras tanto
            if (j && j.paid) { paid(); return; } // el pago entró justo antes de liberar
            if (!j || !j.ok) { holdNote.textContent = L.bkRelErr; return; } // sin respuesta: la reserva sigue, no se puede decir "cancelada"
            stopTimer(); resetPay(); held = null; bkBox.hidden = true; relBtn.hidden = true; pendClear();
            showSent(L.bkRelTitle, L.bkRelBody, "");
            if (calApi) calApi.refresh();
          });
      });

      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (step === 1) { goNext(); return; } // Enter en el paso 1 avanza, no envía
        var d = collect();
        if (d.website) return; // campo trampa: solo lo llenan los bots
        var name = String(d.name || "").trim(), phone = String(d.phone || "").trim();
        msg.className = "gv-lead-msg"; msg.textContent = "";
        var trip = checkTrip(d);
        if (trip) { goStep(1, true); focusBad(checkTrip(d)); return; } // por si el cupo cambió mientras completaba el paso 2
        var bad = checkContact(d), pax = Number(d.pax);
        if (bad) { focusBad(bad); return; }

        var pkg = pkgName();
        // Paquete con reserva por fecha: se crea la reserva pendiente en el servidor (retiene el cupo) en vez de abrir WhatsApp directo.
        if (calApi) { book(d, name, phone, pax, pkg); return; }
        var text = L.hello + " " + pkg + "\n" + L.name + ": " + name +
          (phoneEl ? "\n" + L.phone + ": " + phone : "") +
          (d.date ? "\n" + L.date + ": " + niceDate(d.date) : "") + "\n" + L.pax + ": " + pax + (kidsDetail(d) ? " (" + kidsDetail(d) + ")" : "") +
          (String(d.message || "").trim() ? "\n" + L.notes + ": " + d.message.trim() : "");
        // Se abre WhatsApp en el mismo gesto del toque (así el navegador no lo bloquea) y la consulta se guarda en segundo plano.
        var url = waUrl(text);
        if (G.wa) window.open(url, "_blank", "noopener");
        if (G.leads) {
          try {
            fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
              body: JSON.stringify({ name: name, phone: phone, date: d.date || "", pax: pax, message: (optName() ? L.opt + ": " + optName() + (leadMsg(d) ? " \u00b7 " : "") : "") + leadMsg(d), package: f.getAttribute("data-package") || "", slug: f.getAttribute("data-slug") || "", page: location.pathname, source: "form", website: d.website || "" }) }).catch(function () {});
          } catch (e) {}
        }
        try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "gv_lead_form", item: pkg }); if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { method: "form", item_name: pkg }); if (typeof window.fbq === "function") window.fbq("track", "Lead", { content_ids: window.__GVP && window.__GVP.id ? [window.__GVP.id] : [], content_type: "product", content_name: pkg }); } catch (e) {}

        // Confirmación en el mismo lugar del formulario.
        sentBox.querySelector("[data-sent-title]").textContent = G.wa ? L.sentTitle : L.okTitle;
        sentBox.querySelector("[data-sent-body]").textContent = G.wa ? L.sentBody : L.okBody;
        var again = sentBox.querySelector("[data-wa-again]");
        if (G.wa) again.setAttribute("href", url); else again.hidden = true;
        fields.hidden = true; sentBox.hidden = false;
        emit(f, "sent");
        sentBox.focus({ preventScroll: true });
        if (sentBox.scrollIntoView) sentBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });

      var back = f.querySelector("[data-again]");
      if (back) back.addEventListener("click", function () {
        f.reset(); stopTimer(); resetPay(); held = null; pendClear(); if (bkBox) bkBox.hidden = true; if (relBtn) relBtn.hidden = true; goStep(1, true);
        if (calApi) calApi.reset(); syncPax(); syncOpt(); updSummary(); setErr(nameEl, ""); setErr(phoneEl, "");
        sentBox.hidden = true; fields.hidden = false;
        emit(f, "reset");
        f.querySelector('[data-step="1"]').focus({ preventScroll: true });
      });
      // Volvió de la app del banco y el celular recargó la página: se retoma la reserva Pix de este navegador (pendiente o ya pagada).
      if (calApi && ps) pendResume();
      setTimeout(precargar, 0); // después de ficha.js, que arma el contador de la tarjeta
    });
  }

  // ---- Mapa de calor: hasta dónde baja cada visita y en qué hace clic. Un único envío al salir; sin cookies ni datos personales. ----
  function heat() {
    if (navigator.doNotTrack === "1" || /^\/(admin|api)(\/|$)/.test(location.pathname)) return;
    var maxRatio = 0, clicks = [], sentOnce = false, raf = 0;
    function measure() {
      raf = 0;
      var h = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
      if (!h) return;
      var r = Math.min(1, ((window.pageYOffset || 0) + (window.innerHeight || 0)) / h);
      if (r > maxRatio) maxRatio = r;
    }
    function queue() { if (!raf) raf = requestAnimationFrame(measure); }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    window.addEventListener("load", queue);
    measure();
    doc.addEventListener("click", function (e) {
      if (clicks.length >= 8 || !e.target || !e.target.closest) return;
      var el = e.target.closest("a,button,summary,[data-track]");
      if (!el) return;
      var sec = el.closest("section[id],[data-panel],header,footer,nav"), secName = sec ? (sec.id || sec.getAttribute("data-panel") || sec.tagName.toLowerCase()) : "";
      var txt = (el.getAttribute("data-track") || el.getAttribute("aria-label") || el.textContent || el.getAttribute("href") || "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (txt) clicks.push((secName ? secName + " › " : "") + (el.tagName === "A" ? "enlace: " : "botón: ") + txt);
    }, true);
    function send() {
      if (sentOnce) return;
      sentOnce = true; measure();
      var body = JSON.stringify({ p: location.pathname, v: (window.innerWidth || 1024) < 768 ? "m" : "d", d: Math.floor(maxRatio * 10), c: clicks });
      try {
        if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
        else fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: body, keepalive: true });
      } catch (e) {}
    }
    window.addEventListener("pagehide", send);
    doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "hidden") send(); });
  }

  // ---- Sugerencias de paseos: cuáles se vieron (la mitad de la tarjeta en pantalla) y cuáles se tocaron. Solo cantidades, para ordenar mejor. ----
  function sugeridas() {
    if (navigator.doNotTrack === "1" || !window.IntersectionObserver) return;
    var hay = {}, ya = {};
    function mandar() {
      var r = Object.keys(hay).map(function (k) { return [k, hay[k]]; }); if (!r.length) return;
      hay = {};
      try { navigator.sendBeacon("/api/track", new Blob([JSON.stringify({ p: location.pathname, r: r.slice(0, 12) })], { type: "application/json" })); } catch (e) {}
    }
    var io = new IntersectionObserver(function (l) {
      l.forEach(function (e) { var k = e.target.getAttribute("data-rec"); if (!e.isIntersecting) return; io.unobserve(e.target); if (!ya[k]) { ya[k] = 1; hay[k] = 0; } });
    }, { threshold: 0.5 });
    function mirar() { [].forEach.call(doc.querySelectorAll("[data-rec]"), function (x) { io.observe(x); }); }
    mirar(); doc.addEventListener("gv-rec", mirar); // interes.js agrega tarjetas después
    doc.addEventListener("click", function (e) {
      var x = e.target && e.target.closest && e.target.closest("[data-rec]"), k = x && x.getAttribute("data-rec");
      if (k && ya[k] !== 2) { hay[k] = ya[k] && !(k in hay) ? 2 : 1; ya[k] = 2; } // 2: la vista ya se había mandado
    }, true);
    window.addEventListener("pagehide", mandar);
    doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "hidden") mandar(); });
  }

  function init() { fab(); leadForms(); try { heat(); } catch (e) {} try { sugeridas(); } catch (e) {} }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();
