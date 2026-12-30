import Foundation

/// Una reserva hecha en la app. Queda solo en este celular; el estado real siempre lo dice la web.
struct Reserva: Codable, Identifiable, Equatable {
    static let pendiente = "pendiente", pagada = "pagada", vencida = "vencida", cancelada = "cancelada"
    static let buenosAires = TimeZone(identifier: "America/Argentina/Buenos_Aires")!
    var id: Int, token: String, url: String, titulo: String, fecha: String, hora: String, personas: Int, total: Double, moneda: String
    var guardado = Reserva.pendiente, vence: Double = 0

    var estado: String { guardado == Reserva.pendiente && vence > 0 && Date().timeIntervalSince1970 > vence + 60 ? Reserva.vencida : guardado }
    var voucher: String { "\(Config.web)/api/book/voucher?id=\(id)&token=\(Sitio.codificar(token))" }
    var conHora: Bool { hora.range(of: #"^\d{1,2}:\d{2}$"#, options: .regularExpression) != nil }
    var paso: Bool { cuando("23:59").map { $0 < Date() } ?? false }

    /// Momento del paseo en hora de Buenos Aires; sin horario usa el que se pasa.
    func cuando(_ si: String) -> Date? {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = Reserva.buenosAires; f.dateFormat = "yyyy-MM-dd H:mm"
        return f.date(from: fecha + " " + (conHora ? hora : si))
    }
    var fechaLarga: String {
        guard let t = cuando("12:00") else { return "" }
        let f = DateFormatter(); f.locale = Idioma.local; f.timeZone = Reserva.buenosAires; f.dateStyle = .full
        let s = f.string(from: t); return s.prefix(1).uppercased() + s.dropFirst() + (conHora ? " · " + hora : "")
    }
    var totalTxt: String { total <= 0 ? "" : Reserva.plata(total, moneda) }

    static func plata(_ v: Double, _ moneda: String) -> String {
        let n = NumberFormatter(), entero = v == v.rounded(); n.numberStyle = .decimal; n.locale = Locale(identifier: "pt_BR")
        n.minimumFractionDigits = entero ? 0 : 2; n.maximumFractionDigits = entero ? 0 : 2
        return (moneda == "ARS" ? "$ " : moneda == "USD" ? "US$ " : "R$ ") + (n.string(from: v as NSNumber) ?? "")
    }
}

@MainActor final class Reservas: ObservableObject {
    static let caja = Reservas()
    @Published private(set) var todas: [Reserva]
    private init() { todas = (UserDefaults.standard.data(forKey: "reservas").flatMap { try? JSONDecoder().decode([Reserva].self, from: $0) }) ?? []; ordenar() }

    /// Primero las que vienen, de la más cercana a la más lejana; después las que ya pasaron.
    private func ordenar() {
        let d: (Reserva) -> Date = { $0.cuando("0:00") ?? .distantPast }
        todas.sort { a, b in a.paso != b.paso ? !a.paso : a.paso ? d(a) > d(b) : d(a) < d(b) }
    }
    private func escribir() { ordenar(); UserDefaults.standard.set(try? JSONEncoder().encode(todas), forKey: "reservas") }
    func una(_ id: Int) -> Reserva? { todas.first { $0.id == id } }

    func nueva(_ j: [String: Any]) -> Reserva? {
        let t: (String) -> String = { j[$0] as? String ?? (j[$0] as? NSNumber)?.stringValue ?? "" }
        let id = Int(Red.numero(j["id"])), s = Red.numero(j["segundos"]); guard id > 0, !t("token").isEmpty else { return nil }
        let r = Reserva(id: id, token: t("token"), url: t("url"), titulo: t("titulo"), fecha: t("fecha"), hora: t("hora"), personas: Int(Red.numero(j["personas"])), total: Red.numero(j["total"]), moneda: t("moneda"), vence: s > 0 ? Date().timeIntervalSince1970 + s : 0)
        todas.removeAll { $0.id == id }; todas.append(r); escribir(); return r
    }
    /// true si cambió.
    @discardableResult func estado(_ id: Int, _ v: String) -> Bool {
        guard let i = todas.firstIndex(where: { $0.id == id }), todas[i].guardado != v else { return false }
        todas[i].guardado = v; escribir(); return true
    }
    func quitar(_ id: Int) { try? FileManager.default.removeItem(at: Reservas.archivo(id)); todas.removeAll { $0.id == id }; escribir() }

    /// Le pregunta a la web cómo está. true si cambió.
    func consultar(_ r: Reserva) async -> Bool {
        guard let e = try? await Red.json("\(Config.web)/api/book/status?id=\(r.id)&token=\(Sitio.codificar(r.token))") else { return false }
        let v = (e["paid"] as? NSNumber)?.boolValue == true ? Reserva.pagada : e["status"] as? String ?? ""
        return [Reserva.pagada, Reserva.vencida, Reserva.cancelada].contains(v) && estado(r.id, v)
    }
    /// Las que todavía pueden pagarse.
    var abiertas: [Reserva] { todas.filter { $0.guardado != Reserva.pagada && $0.guardado != Reserva.cancelada && !$0.paso } }

    // ---- Voucher guardado, para mostrarlo sin conexión
    private static func archivo(_ id: Int) -> URL { carpeta("vouchers").appendingPathComponent("\(id).html") }
    func guardarVoucher(_ r: Reserva) async { if let h = try? await Red.leer(r.voucher) { try? h.write(to: Reservas.archivo(r.id), atomically: true, encoding: .utf8) } }
    func voucherGuardado(_ u: URL) -> String? {
        guard Sitio.entero(u) == "/api/book/voucher", let id = Int(Sitio.consulta(u, "id") ?? ""), let r = una(id), r.token == Sitio.consulta(u, "token") else { return nil }
        return try? String(contentsOf: Reservas.archivo(id), encoding: .utf8)
    }
}

/// Carpeta de la app que iOS no borra solo ni copia a iCloud.
func carpeta(_ n: String) -> URL {
    var c = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent(n, isDirectory: true)
    try? FileManager.default.createDirectory(at: c, withIntermediateDirectories: true)
    var v = URLResourceValues(); v.isExcludedFromBackup = true; try? c.setResourceValues(v); return c
}
