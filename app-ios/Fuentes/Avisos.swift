import BackgroundTasks
import UIKit
import UserNotifications

/// Notificaciones. Las de reservas y viaje quedan programadas en el propio celular con lo que el cliente hizo en la app. Las novedades las
/// escribe el dueño en el panel de la web: la app pregunta al abrirse y cuando iOS la deja trabajar de fondo (/api/app), sin mandar ningún
/// dato del celular ni de la persona. En iPhone el sistema decide cada cuánto corre lo de fondo: para que lleguen al instante hace falta el
/// servicio de Apple (APNs), que se activa con la cuenta de desarrollador.
@MainActor enum Avisos {
    static let tarea = "com.gasparottoviajes.app.revisar"
    private static let centro = UNUserNotificationCenter.current()
    private static let caja = UserDefaults.standard
    private static let dia: TimeInterval = 86400, hora: TimeInterval = 3600

    // ---- Permiso
    /// Cuenta las veces que se abrió la app.
    static func abrio() { caja.set(min(caja.integer(forKey: "veces") + 1, 9), forKey: "veces") }
    /// Desde la segunda vez, y una sola vez: se explica para qué son los avisos y recién si dice que sí aparece el permiso de iOS.
    static func ofrecer(_ vc: UIViewController) {
        guard caja.integer(forKey: "veces") >= 2, !caja.bool(forKey: "ofrecido"), !caja.bool(forKey: "pedido"), vc.presentedViewController == nil else { return }
        caja.set(true, forKey: "ofrecido")
        let a = UIAlertController(title: L("ofrecer"), message: L("ofrecer_txt"), preferredStyle: .alert)
        a.addAction(UIAlertAction(title: L("ahora_no"), style: .cancel))
        let si = UIAlertAction(title: L("activar"), style: .default) { _ in permiso() }
        a.addAction(si); a.preferredAction = si; vc.present(a, animated: true)
    }
    /// Pide permiso una sola vez y cuando tiene sentido: al pagar una reserva, guardar un favorito o poner la fecha del viaje.
    static func permiso() {
        guard !caja.bool(forKey: "pedido") else { return }
        caja.set(true, forKey: "pedido")
        Task {
            guard (try? await centro.requestAuthorization(options: [.alert, .sound])) == true else { return }
            // Lo que se programó antes de tener permiso se vuelve a poner.
            for r in Reservas.caja.todas where r.guardado == Reserva.pagada { recordar(r) }
            if let d = caja.object(forKey: "viaje") as? Date { viaje(d) }
            await novedades()
        }
    }
    private static func puede() async -> Bool { [.authorized, .provisional, .ephemeral].contains(await centro.notificationSettings().authorizationStatus) }

    // ---- Mostrar o programar
    private static func poner(_ id: String, _ titulo: String, _ texto: String, en: Date? = nil, seccion: Int = Sitio.inicio, url: String? = nil, novedad: Int = 0, fuerte: Bool = false) {
        let c = UNMutableNotificationContent(); c.title = titulo; c.body = texto; c.sound = .default
        var d: [String: Any] = ["seccion": seccion, "novedad": novedad]; if let url { d["url"] = url }; c.userInfo = d
        if fuerte { c.interruptionLevel = .active; c.relevanceScore = 1 }
        var cuando: UNNotificationTrigger?
        if let en { guard en.timeIntervalSinceNow > 1 else { return }; cuando = UNTimeIntervalNotificationTrigger(timeInterval: en.timeIntervalSinceNow, repeats: false) }
        centro.add(UNNotificationRequest(identifier: id, content: c, trigger: cuando))
    }
    private static func sacar(_ ids: [String]) { centro.removePendingNotificationRequests(withIdentifiers: ids); centro.removeDeliveredNotifications(withIdentifiers: ids) }

    // ---- Reservas
    /// Reserva pagada: aviso la tarde anterior, tres horas antes si hay horario y, al día siguiente, el pedido de opinión.
    static func recordar(_ r: Reserva) {
        guard let t = r.cuando("9:00"), t > Date() else { return }
        var c = Calendar(identifier: .gregorian); c.timeZone = Reserva.buenosAires
        let texto = r.conHora ? L("av_hora", r.hora) : L("av_sin_hora"), base = c.startOfDay(for: t)
        poner("manana-\(r.id)", L("av_manana", r.titulo), texto, en: Config.apurada ? Date() + 12 : base - 6 * hora, seccion: Sitio.viaje, fuerte: true)
        if r.conHora { poner("hoy-\(r.id)", L("av_hoy", r.titulo), texto, en: t - 3 * hora, seccion: Sitio.viaje, fuerte: true) }
        if resena != nil { poner("resena-\(r.id)", L("av_resena", r.titulo), L("av_resena_txt"), en: base + dia + 11 * hora, seccion: -1) }
        Task { await Reservas.caja.guardarVoucher(r) }
    }
    static func olvidar(_ id: Int) { sacar(["manana-\(id)", "hoy-\(id)", "resena-\(id)", "pago-\(id)"]) }
    /// Entró el pago y la app no está a la vista (por ejemplo, está en la app del banco).
    static func pagada(_ r: Reserva) { poner("pago-\(r.id)", L("av_pago"), L("av_pago_txt", r.titulo), seccion: Sitio.viaje, fuerte: true) }

    /// Le pregunta a la web por las reservas sin pagar. Devuelve si alguna cambió.
    @discardableResult static func revisarPagos(avisar: Bool) async -> Bool {
        var cambio = false
        for r in Reservas.caja.abiertas where await Reservas.caja.consultar(r) {
            cambio = true
            if Reservas.caja.una(r.id)?.guardado == Reserva.pagada { recordar(r); if avisar { pagada(r) } }
        }
        return cambio
    }

    // ---- Viaje
    static func viaje(_ d: Date?) {
        sacar(["semana", "vispera"]); guard let d else { return }
        poner("semana", L("av_semana"), L("av_semana_txt"), en: d - 7 * dia + 10 * hora, seccion: Sitio.favoritos)
        poner("vispera", L("av_vispera"), L("av_vispera_txt"), en: d - dia + 10 * hora, seccion: Sitio.viaje)
    }

    // ---- Reserva por la mitad: un solo aviso, a las tres horas y nunca de noche; el mismo paseo no se repite en una semana
    static func dejada(url: String, titulo: String) {
        guard Sitio.propia(URL(string: url)), !titulo.isEmpty else { return }
        if url == caja.string(forKey: "dejada_url"), let a = caja.object(forKey: "dejada_aviso") as? Date, a < Date(), Date().timeIntervalSince(a) < 7 * dia { return }
        var t = Date() + 3 * hora; let c = Calendar.current, h = c.component(.hour, from: t)
        if h >= 21 { t += dia }
        if h >= 21 || h < 10 { t = c.date(bySettingHour: 10, minute: 0, second: 0, of: t) ?? t }
        if Config.apurada { t = Date() + 15 }
        caja.set(url, forKey: "dejada_url"); caja.set(t, forKey: "dejada_aviso")
        poner("dejada", L("av_dejada"), L("av_dejada_txt", titulo), en: t, url: url)
    }
    static func termino() { sacar(["dejada"]) }

    /// Enlace para opinar en Google: el mismo que muestra la web.
    static var resena: URL? { caja.string(forKey: "resena").flatMap(URL.init(string:)) }
    static func guardarResena(_ u: String) { if u.hasPrefix("https://search.google.com/local/writereview?") { caja.set(u, forKey: "resena") } }

    // ---- Precios de los favoritos, una vez por día
    static func precios(ya: Bool = false) async {
        let ahora = Date().timeIntervalSince1970; guard ya || ahora - caja.double(forKey: "precios") > 20 * hora, !Favoritos.caja.todos.isEmpty else { return }
        caja.set(ahora, forKey: "precios")
        for f in await Favoritos.caja.renovar(cada: 0) { poner("precio-" + f.url, L("av_precio", f.titulo), L("av_precio_txt", Reserva.plata(f.antes, "BRL"), Reserva.plata(f.precio, "BRL")), url: f.url) }
    }

    // ---- Novedades del panel
    static func novedades() async {
        let c = Calendar.current, h = c.component(.hour, from: Date()); guard (9..<21).contains(h) || Config.apurada else { return } // de noche no: queda para la mañana
        let k = c.dateComponents([.year, .month, .day], from: Date()), hoy = "\(k.year!)-\(k.month!)-\(k.day!)", primera = hoy != caja.string(forKey: "uso") && !Config.prueba
        guard let j = try? await Red.json(Config.web + "/api/app" + (primera ? "?hoy=1" : "")), let l = j["avisos"] as? [[String: Any]] else { return }
        if primera { caja.set(hoy, forKey: "uso") }
        let visto = caja.object(forKey: "novedad") as? Int, ids = l.map { Int(Red.numero($0["id"])) }, ultimo = max(visto ?? 0, ids.max() ?? 0), si = await puede()
        // Al instalar la app no salen las que ya estaban dando vueltas; después, cada una se muestra una sola vez.
        if let visto, si { for (i, a) in l.enumerated() where ids[i] > visto {
            guard let x = a[Idioma.actual] as? [String], x.count == 2 else { continue }
            let camino = a["camino"] as? String ?? ""
            poner("novedad-\(ids[i])", x[0], x[1], url: camino.hasPrefix("/") ? Sitio.url(camino).absoluteString : nil, novedad: ids[i])
        } }
        if visto == nil || si { caja.set(ultimo, forKey: "novedad") } // sin permiso no se vio nada: si lo da más tarde, todavía le llega
    }
    /// Cuenta que se tocó una novedad, para que el dueño vea en el panel cuáles funcionan.
    static func abierta(_ id: Int) { Task { await Red.mandar(Config.web + "/api/app", ["abierta": id]) } }

    // ---- De fondo
    static func registrar() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: tarea, using: .main) { t in
            let trabajo = Task { @MainActor in agendar(); await revisarPagos(avisar: true); await novedades(); await precios(); t.setTaskCompleted(success: true) }
            t.expirationHandler = { trabajo.cancel() }
        }
    }
    static func agendar() { let p = BGAppRefreshTaskRequest(identifier: tarea); p.earliestBeginDate = Date() + 1800; try? BGTaskScheduler.shared.submit(p) }

    /// Al salir de la app con un pago pendiente se sigue mirando mientras iOS lo permite (medio minuto): alcanza para pagar en el banco con el código ya copiado.
    static func alSalir() {
        agendar(); guard !Reservas.caja.abiertas.isEmpty else { return }
        terminarFondo(); fondo = UIApplication.shared.beginBackgroundTask { MainActor.assumeIsolated { terminarFondo() } }
        Task {
            while fondo != .invalid, UIApplication.shared.applicationState != .active, !Reservas.caja.abiertas.isEmpty { await revisarPagos(avisar: true); try? await Task.sleep(nanoseconds: 4_000_000_000) }
            terminarFondo()
        }
    }
    private static var fondo = UIBackgroundTaskIdentifier.invalid
    private static func terminarFondo() { if fondo != .invalid { UIApplication.shared.endBackgroundTask(fondo); fondo = .invalid } }
    static func alEntrar() { Task { await revisarPagos(avisar: false); await novedades(); await precios() } }
}
