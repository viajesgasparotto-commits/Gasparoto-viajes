import SwiftUI
import UserNotifications

struct Encabezado: View {
    let t: String
    init(_ k: String) { t = L(k) }
    var body: some View { Text(t).font(Letra.titulo(28)).foregroundStyle(Color.tinta).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.top, 14).padding(.bottom, 12).background(Color.white).accessibilityAddTraits(.isHeader) }
}
struct Lleno: ButtonStyle {
    var fondo = Color.marca, letra = Color.white
    func makeBody(configuration c: Configuration) -> some View { c.label.font(Letra.fuerte(16)).foregroundStyle(letra).padding(.horizontal, 20).frame(minHeight: 48).background(fondo, in: RoundedRectangle(cornerRadius: 10, style: .continuous)).opacity(c.isPressed ? 0.75 : 1) }
}
struct Suelto: ButtonStyle {
    var letra = Color.marca
    func makeBody(configuration c: Configuration) -> some View { c.label.font(Letra.fuerte(16)).foregroundStyle(letra).padding(.horizontal, 12).frame(minHeight: 48).contentShape(Rectangle()).opacity(c.isPressed ? 0.6 : 1) }
}

// ---- Favoritos
struct FavoritosVista: View {
    weak var tabs: Pestanas?
    @ObservedObject private var caja = Favoritos.caja
    var body: some View {
        VStack(spacing: 0) {
            Encabezado("favoritos")
            if caja.todos.isEmpty { vacio } else {
                ScrollView { LazyVStack(spacing: 16) { ForEach(caja.todos) { tarjeta($0) } }.padding(.horizontal, 16).padding(.top, 4).padding(.bottom, 24).animation(.easeInOut(duration: 0.22), value: caja.todos.map(\.id)) }
            }
        }.background(Color.white).task { await caja.renovar(cada: 1800) }
    }
    private var vacio: some View {
        VStack(spacing: 8) {
            Image(systemName: "heart").font(.system(size: 34, weight: .medium)).foregroundStyle(Color.marca).frame(width: 88, height: 88).background(Color.niebla, in: Circle()).padding(.bottom, 16).accessibilityHidden(true)
            Text(L("sin_favoritos")).font(Letra.titulo(22)).foregroundStyle(Color.tinta)
            Text(L("sin_favoritos_txt")).font(Letra.media(16)).foregroundStyle(Color.gris).padding(.bottom, 16)
            Button(L("ver_paseos")) { tabs?.irA(Sitio.paseos) }.buttonStyle(Lleno())
        }.multilineTextAlignment(.center).padding(32).frame(maxWidth: .infinity, maxHeight: .infinity)
    }
    private func tarjeta(_ f: Favorito) -> some View {
        let bajo = f.antes > f.precio && f.precio > 0, hoy = Reserva.plata(f.precio, "BRL")
        return VStack(spacing: 0) {
            Button { if let u = URL(string: f.url) { tabs?.abrir(camino: Sitio.camino(u)) } } label: { Foto(url: f.foto).frame(height: 190).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityHidden(true)
            HStack(spacing: 8) {
                Button { if let u = URL(string: f.url) { tabs?.abrir(camino: Sitio.camino(u)) } } label: {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(f.titulo).font(Letra.titulo(18)).foregroundStyle(Color.tinta).multilineTextAlignment(.leading)
                        if f.precio > 0 { Text(bajo ? L("bajo_a", Reserva.plata(f.antes, "BRL"), hoy) : L("desde", hoy)).font(bajo ? Letra.fuerte(15.5) : Letra.media(15.5)).foregroundStyle(bajo ? Color.ok : Color.gris) }
                    }.frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
                }.buttonStyle(.plain)
                Button { quitar(f) } label: { Image(systemName: "heart.fill").font(.system(size: 20)).foregroundStyle(Color.corazon).frame(width: 48, height: 48) }.accessibilityLabel(L("quitar") + ": " + f.titulo)
            }.padding(.leading, 16).padding(.trailing, 6).padding(.vertical, 10)
        }.background(Color.white).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous)).overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.linea, lineWidth: 1))
    }
    private func quitar(_ f: Favorito) {
        let i = caja.todos.firstIndex(of: f) ?? 0; Vibrar.medio(); caja.sacar(f.url)
        if let v = tabs?.selectedViewController?.view { Cartel.mostrar(en: v, L("quitado"), boton: L("deshacer"), sobre: 12) { caja.poner(f, en: i) } }
    }
}

// ---- Minha viagem: cuenta regresiva y las reservas hechas en la app
struct ViajeVista: View {
    weak var tabs: Pestanas?
    @ObservedObject private var caja = Reservas.caja
    @State private var dia = UserDefaults.standard.object(forKey: "viaje") as? Date
    @State private var elegida = Date()
    @State private var eligiendo = false
    @State private var sacar: Reserva?
    private var faltan: Int { dia.map { Calendar.current.dateComponents([.day], from: Calendar.current.startOfDay(for: Date()), to: Calendar.current.startOfDay(for: $0)).day ?? 0 } ?? 0 }

    var body: some View {
        VStack(spacing: 0) {
            Encabezado("mi_viaje")
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    cabeza
                    Text(L("mis_reservas")).font(Letra.titulo(20)).foregroundStyle(Color.tinta).padding(.top, 28).padding(.bottom, 12).accessibilityAddTraits(.isHeader)
                    if caja.todas.isEmpty {
                        VStack(alignment: .leading, spacing: 14) { Text(L("sin_reservas")).font(Letra.media(16)).foregroundStyle(Color.gris); Button(L("ver_paseos")) { tabs?.irA(Sitio.paseos) }.buttonStyle(Lleno()) }
                            .padding(20).frame(maxWidth: .infinity, alignment: .leading).background(Color.niebla, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    } else { VStack(spacing: 12) { ForEach(caja.todas) { fila($0) } } }
                }.padding(.horizontal, 16).padding(.top, 4).padding(.bottom, 24)
            }.refreshable { await Avisos.revisarPagos(avisar: false) }
        }.background(Color.white)
        .task { if dia != nil, faltan < -15 { poner(nil) }; await Avisos.revisarPagos(avisar: false) } // las que esperan el pago se preguntan a la web cada vez que se abre
        .sheet(isPresented: $eligiendo) { calendario }
        .alert(L("quitar_reserva"), isPresented: Binding(get: { sacar != nil }, set: { if !$0 { sacar = nil } }), presenting: sacar) { r in
            Button(L("no"), role: .cancel) {}; Button(L("sacar"), role: .destructive) { Avisos.olvidar(r.id); caja.quitar(r.id) }
        } message: { _ in Text(L("quitar_reserva_txt")) }
    }
    private func poner(_ d: Date?) { dia = d; if let d { UserDefaults.standard.set(d, forKey: "viaje") } else { UserDefaults.standard.removeObject(forKey: "viaje") }; Avisos.viaje(d) }

    private var cabeza: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(dia == nil ? L("cuando") : faltan > 0 ? plural("faltan", faltan) : L(faltan == 0 ? "hoy" : "en_viaje")).font(Letra.titulo(26)).foregroundStyle(.white)
            Text(dia.map { $0.formatted(.dateTime.day().month(.wide).year().locale(Idioma.local)) } ?? L("cuando_txt")).font(Letra.media(16)).foregroundStyle(.white.opacity(0.88))
            HStack(spacing: 4) {
                Button(L(dia == nil ? "elegir_fecha" : "cambiar")) { elegida = dia ?? Date(); eligiendo = true }.buttonStyle(Lleno(fondo: .white, letra: .marca))
                if dia != nil { Button(L("borrar")) { poner(nil) }.buttonStyle(Suelto(letra: .white)) }
            }.padding(.top, 10)
        }.padding(20).frame(maxWidth: .infinity, alignment: .leading).background(Color.marca, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
    private var calendario: some View {
        VStack(spacing: 12) {
            Text(L("cuando")).font(Letra.titulo(22)).foregroundStyle(Color.tinta).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 24)
            DatePicker("", selection: $elegida, in: Calendar.current.startOfDay(for: Date())..., displayedComponents: .date).datePickerStyle(.graphical).labelsHidden().environment(\.locale, Idioma.local).tint(.marca)
            Button { eligiendo = false; poner(Calendar.current.startOfDay(for: elegida)); Avisos.permiso() } label: { Text(L("guardar_fecha")).frame(maxWidth: .infinity) }.buttonStyle(Lleno())
        }.padding(.horizontal, 20).padding(.bottom, 12).presentationDetents([.height(560), .large]).presentationDragIndicator(.visible)
    }
    private func fila(_ r: Reserva) -> some View {
        let e = r.estado, paga = e == Reserva.pagada, espera = e == Reserva.pendiente
        return VStack(alignment: .leading, spacing: 2) {
            Text(L(paga ? "pagada" : espera ? "pendiente" : e == Reserva.cancelada ? "cancelada" : "vencida")).font(Letra.fuerte(14)).foregroundStyle(paga ? Color.ok : espera ? Color.marca : Color.gris)
            Text(r.titulo).font(Letra.titulo(19)).foregroundStyle(Color.tinta)
            Text(r.fechaLarga).font(Letra.fuerte(16)).foregroundStyle(Color.tinta).padding(.top, 5)
            Text(([plural("personas", r.personas), r.totalTxt, L("reserva_n", r.id)] as [String]).filter { !$0.isEmpty }.joined(separator: " · ")).font(Letra.media(15)).foregroundStyle(Color.gris)
            ViewThatFits(in: .horizontal) { HStack(spacing: 0) { botones(r, paga, espera) }; VStack(alignment: .leading, spacing: 0) { botones(r, paga, espera) } }.padding(.top, 8)
        }.padding(.leading, 16).padding(.trailing, 8).padding(.top, 14).padding(.bottom, 8).frame(maxWidth: .infinity, alignment: .leading)
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.linea, lineWidth: 1)).opacity(r.paso || (!paga && !espera) ? 0.65 : 1)
        .contentShape(Rectangle()).contextMenu { Button(L("sacar"), systemImage: "trash", role: .destructive) { sacar = r } }
    }
    @ViewBuilder private func botones(_ r: Reserva, _ paga: Bool, _ espera: Bool) -> some View {
        Button(L(paga ? "voucher" : espera ? "pagar" : "reservar_otra")) { if let u = URL(string: paga ? r.voucher : r.url) { tabs?.abrir(u) } }.buttonStyle(Lleno())
        if paga, !r.paso { Button(L("calendario")) { if let tabs { Fuera.calendario(tabs, r) } }.buttonStyle(Suelto()) }
        Button(L("consulta")) { if let tabs { Contacto.abrir(tabs, L("consulta_txt", r.id, r.titulo)) } }.buttonStyle(Suelto(letra: .ok))
    }
}

// ---- Más
@MainActor final class MasModelo: ObservableObject {
    static let monedas = [("BRL", "R$ · Real"), ("ARS", "$ · Peso argentino"), ("USD", "US$ · Dólar")]
    @Published var moneda: Int?
}
struct MasVista: View {
    weak var tabs: Pestanas?
    @ObservedObject var modelo: MasModelo
    @State private var idioma = false
    @State private var moneda = false
    init(tabs: Pestanas, modelo: MasModelo) { self.tabs = tabs; self.modelo = modelo }
    var body: some View {
        VStack(spacing: 0) {
            Encabezado("mas")
            ScrollView {
                VStack(spacing: 0) {
                    fila(Image("WhatsApp"), "whatsapp", L("whatsapp_txt"), color: .ok) { if let tabs { Contacto.abrir(tabs) } }
                    corte
                    fila(Image(systemName: "newspaper"), "notas", Idioma.actual == "pt" ? nil : L("notas_txt")) { tabs?.abrir(camino: "/blog/") }
                    fila(Image(systemName: "bus"), "traslados") { tabs?.abrir(camino: "/traslados/") }
                    fila(Image(systemName: "mappin.and.ellipse"), "donde", L("direccion")) { if let tabs, let u = URL(string: "https://maps.apple.com/?q=" + Sitio.codificar("Gasparotto Viajes, " + L("direccion"))) { Fuera.abrir(tabs, u) } }
                    corte
                    fila(Image(systemName: "globe"), "idioma", Idioma.nombres[Idioma.todos.firstIndex(of: Idioma.actual) ?? 0]) { idioma = true }
                    fila(Image(systemName: "bell"), "avisos", L("avisos_txt")) { if let u = URL(string: ajustes) { UIApplication.shared.open(u) } }
                    if let m = modelo.moneda { fila(Image(systemName: "banknote"), "moneda", MasModelo.monedas[m].1) { moneda = true } }
                    fila(Image(systemName: "square.and.arrow.up"), "indicar") { if let tabs { Fuera.compartir(tabs, [L("indicar_txt") + " " + Sitio.url("/").absoluteString]) } }
                    fila(Image(systemName: "hand.raised"), "privacidad") { tabs?.abrir(camino: "/privacidade/") }
                    Text(L("version", Config.version)).font(Letra.media(13)).foregroundStyle(Color.gris).frame(maxWidth: .infinity, alignment: .leading).padding(20)
                }
            }
        }.background(Color.white).onAppear { tabs?.leerMoneda() }
        .confirmationDialog(L("idioma"), isPresented: $idioma, titleVisibility: .visible) { ForEach(0..<3) { i in Button(Idioma.nombres[i]) { if Idioma.todos[i] != Idioma.actual { Idioma.poner(Idioma.todos[i]); Escena.armar() } } } }
        .confirmationDialog(L("moneda"), isPresented: $moneda, titleVisibility: .visible) { ForEach(0..<3) { i in Button(MasModelo.monedas[i].1) { tabs?.ponerMoneda(i) } } }
    }
    private var ajustes: String { if #available(iOS 16, *) { return UIApplication.openNotificationSettingsURLString }; return UIApplication.openSettingsURLString }
    private var corte: some View { Color.niebla.frame(height: 8) }
    private func fila(_ i: Image, _ k: String, _ sub: String? = nil, color: Color = .marca, _ f: @escaping () -> Void) -> some View {
        Button(action: f) {
            HStack(spacing: 18) {
                i.font(.system(size: 19, weight: .medium)).foregroundStyle(color).frame(width: 26)
                VStack(alignment: .leading, spacing: 1) { Text(L(k)).font(Letra.fuerte(17)).foregroundStyle(Color.tinta); if let sub { Text(sub).font(Letra.media(14)).foregroundStyle(Color.gris) } }.multilineTextAlignment(.leading)
                Spacer(minLength: 8); Image(systemName: "chevron.forward").font(.system(size: 14, weight: .semibold)).foregroundStyle(Color.gris.opacity(0.7))
            }.padding(.horizontal, 20).padding(.vertical, 10).frame(minHeight: 60).contentShape(Rectangle())
        }.buttonStyle(Toque()).accessibilityElement(children: .combine)
    }
}
struct Toque: ButtonStyle { func makeBody(configuration c: Configuration) -> some View { c.label.background(c.isPressed ? Color.niebla : Color.clear) } }
