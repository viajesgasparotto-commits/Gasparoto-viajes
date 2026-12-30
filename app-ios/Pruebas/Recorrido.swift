import XCTest

/// Usa la app como una persona, en un iPhone simulado, y saca fotos. "Local" compra contra una copia de la web con pagos inventados; "Real" solo mira la web de verdad.
class Recorrido: XCTestCase {
    let app = XCUIApplication(), inicio = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private var n = 0, fallas: [String] = []

    override func setUp() { continueAfterFailure = true; app.launchArguments = ["-AppleLanguages", "(pt-BR)", "-AppleLocale", "pt_BR"] }

    func foto(_ t: String) { n += 1; let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = String(format: "%02d-", n) + t; a.lifetime = .keepAlways; add(a) }
    func p(_ s: String) { print("PRUEBA \(s)") }
    func mal(_ s: String) { fallas.append(s); p("✗ \(s)"); foto("falta") }
    func esperar(_ s: Double) { RunLoop.current.run(until: Date() + s) }

    // Se lee la pantalla entera de una vez: preguntar elemento por elemento es lentísimo con páginas largas.
    private func todos(_ x: XCUIApplication) -> [XCUIElementSnapshot] {
        guard let r = try? x.snapshot() else { return [] }
        var l: [XCUIElementSnapshot] = []; func bajar(_ s: XCUIElementSnapshot) { l.append(s); s.children.forEach(bajar) }; bajar(r); return l
    }
    /// Busca por el texto que lee VoiceOver. De las que se ven, la primera o la última.
    func buscar(_ re: String, _ espera: Double = 14, ultimo: Bool = false, en x: XCUIApplication? = nil) -> CGRect? {
        let fin = Date() + espera, m = "^(?is:" + re + ")$"
        repeat {
            let l = todos(x ?? app), marco = l.first?.frame ?? .zero
            let v = l.dropFirst().filter { $0.elementType != .window && $0.frame.width > 1 && marco.contains(CGPoint(x: $0.frame.midX, y: $0.frame.midY)) && $0.label.range(of: m, options: .regularExpression) != nil }
            if let e = ultimo ? v.last : v.first { return e.frame }
            esperar(0.6)
        } while Date() < fin
        return nil
    }
    func tocar(_ f: CGRect, en x: XCUIApplication? = nil) { (x ?? app).coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: f.midX, dy: f.midY)).tap() }
    @discardableResult func tocar(_ re: String, _ espera: Double = 14, y: Double = 1, ultimo: Bool = false, opcional: Bool = false, en x: XCUIApplication? = nil) -> Bool {
        guard let e = buscar(re, espera, ultimo: ultimo, en: x) else { if !opcional { mal("no apareció \(re)") }; return false }
        p("toqué \(re)"); tocar(e, en: x); esperar(y); return true
    }
    func campos() -> [CGRect] { todos(app).filter { $0.elementType == .textField && $0.frame.width > 1 }.map(\.frame) }
    @discardableResult func ver(_ re: String, _ que: String, _ espera: Double = 16) -> Bool { let si = buscar(re, espera) != nil; if si { p("✓ \(que)") } else { mal(que) }; return si }
    func bajar(_ veces: Int = 1) { for _ in 0..<veces { app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.78)).press(forDuration: 0.02, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.28))); esperar(1.4) } }
    func volver() { tocar("Voltar", y: 1.5) }
    func pestana(_ t: String, y: Double = 1.5) { if tocar(t, 10, y: y, ultimo: true) { p("pestaña \(t)") } }
    func abrir(_ y: Double = 6) { app.terminate(); app.launch(); esperar(y) }
    func aviso(_ re: String, _ que: String, _ espera: Double = 60, tocarlo: Bool = false) {
        guard let e = buscar(".*" + re + ".*", espera, en: inicio) else { mal(que); return }
        p("✓ \(que)"); foto("aviso"); if tocarlo { tocar(e, en: inicio); esperar(5) }
    }
    func permitir() { if tocar("Ativar avisos", 12, opcional: true) { foto("permiso"); tocar("Allow|Permitir", 8, y: 2, opcional: true, en: inicio) } }
    override func tearDown() { p(fallas.isEmpty ? "Todo OK" : "FALLAS: " + fallas.joined(separator: " | ")); XCTAssertTrue(fallas.isEmpty, fallas.joined(separator: "\n")) }
}

final class Real: Recorrido {
    func testMirar() {
        abrir(9); foto("inicio"); ver("Os mais procurados", "portada propia con los paseos", 30); abrir(5); foto("ofrecer"); permitir(); esperar(2)
        for i in 1...4 { bajar(); foto("inicio-\(i)") }
        pestana("Passeios", y: 4); foto("paseos"); tocar("Tango", y: 3); foto("tango"); tocar("Tango Porteño.*", y: 8); foto("paseo"); ver("Voltar", "barra con volver")
        if buscar("Aceitar", 1) != nil { mal("aparece el aviso de cookies") }
        for i in 1...3 { bajar(); foto("paseo-\(i)") }
        tocar("Reservar", y: 3, ultimo: true); foto("reservar"); ver("Data e pessoas", "se abre la reserva"); tocar("Fechar.*|Close|Cerrar", y: 2, opcional: true)
        tocar("Salvar nos favoritos", y: 2); foto("favorito"); volver()
        pestana("Favoritos", y: 4); foto("favoritos"); ver("Tango Porteño.*", "quedó en favoritos"); pestana("Viagem"); foto("viaje"); pestana("Mais"); foto("mas")
        tocar("Dicas de Buenos Aires.*", y: 6); foto("blog"); app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5))); esperar(1.5); ver("Política de privacidade", "vuelve deslizando desde el borde")
        pestana("Início", y: 2); foto("fin")
    }
}

final class Local: Recorrido {
    let dia = "(segunda|terça|quarta|quinta|sexta|sábado|domingo).*\\d.*"
    func web(_ c: String) { let s = expectation(description: c); URLSession.shared.dataTask(with: URL(string: "http://localhost:8788" + c)!) { _, r, e in print("PRUEBA   web \(c) \((r as? HTTPURLResponse)?.statusCode ?? 0) \(e?.localizedDescription ?? "")"); s.fulfill() }.resume(); wait(for: [s], timeout: 15) }

    func testCompra() {
        abrir(8); ver("Os mais procurados", "portada propia con los paseos", 30); foto("inicio")
        abrir(5); foto("ofrecer"); permitir(); web("/__aviso?t=Oferta%20de%20ver%C3%A3o&c=/paquetes/palacio-tango/"); abrir(3)
        aviso("Oferta de ver", "llega la notificación escrita en el panel", 40, tocarlo: true); foto("novedad-abierta"); ver("Palacio Tango", "la notificación del panel abre su paseo"); volver()
        pestana("Passeios", y: 3); foto("paseos"); tocar("City tour"); tocar("City Tour Clássico.*", y: 5); foto("paseo")
        tocar("Salvar nos favoritos", y: 1); foto("favorito-guardado"); web("/__precio?s=city-tour-classico&p=R$%20120"); esperar(4)
        tocar("Reservar", y: 2, ultimo: true); ver("Data e pessoas", "se abre la reserva"); foto("reservar"); tocar(dia, ultimo: true); tocar("Continuar.*", y: 2, ultimo: true); foto("datos")
        XCUIDevice.shared.press(.home); aviso("Quer terminar a sua reserva", "recuerda la reserva por la mitad", 60, tocarlo: true); foto("vuelve"); ver("Reservar", "el recordatorio vuelve al paseo")
        tocar("Reservar", y: 2, ultimo: true); tocar(dia, ultimo: true); tocar("Continuar.*", y: 2, ultimo: true)
        for (i, t) in ["Teste", "+5511988880000"].enumerated() { let c = campos(); p("  campos \(c.count)"); if c.count > i { tocar(c[i]); esperar(2); app.typeText(t); esperar(0.6); foto("campo-\(i + 1)"); tocar("Dados de contato", y: 1.5) } else { mal("no están los campos") } }
        foto("teclado"); tocar(".*(pagar|garantir|reservar meu|gerar|confirmar).*", y: 5, ultimo: true); foto("pix"); tocar(".*copiar.*", y: 1); foto("pix-copiado"); ver(".*copiad.*", "copia el código Pix")
        XCUIDevice.shared.press(.home); esperar(2); web("/__pay"); aviso("Pagamento confirmado", "avisa que entró el pago con la app de fondo", 60); aviso("Amanhã: City Tour", "recuerda el paseo", 40, tocarlo: true)
        foto("mi-viaje"); ver("Paga e confirmada", "la reserva pagada está en Minha viagem")
        tocar("Escolher a data", y: 2); foto("fecha"); tocar("Salvar a data", y: 2); foto("mi-viaje-fecha")
        tocar("Voucher", y: 4); foto("voucher"); ver(".*Total pago.*|.*City Tour.*", "abre el voucher"); volver(); tocar("Calendário", y: 5); foto("calendario"); tocar("Cancel|Cancelar", 6, y: 1, opcional: true); tocar("Discard.*|Descartar.*", 4, y: 1, opcional: true)
        abrir(6); pestana("Favoritos", y: 4); foto("favoritos"); ver("City Tour Clássico.*", "el paseo quedó guardado"); ver(".*Baixou de.*", "muestra cuánto bajó")
        pestana("Mais"); foto("mas"); tocar("Moeda.*", y: 1.5); foto("moneda"); tocar(".*Peso argentino", y: 3); pestana("Passeios", y: 3); foto("pesos"); ver(".*\\$ \\d+\\.\\d{3}.*", "precios en pesos")
        pestana("Início", y: 2); ver("Vistos há pouco", "vistos hace poco"); tocar("Buscar tango.*", y: 3); app.typeText("tigre"); esperar(1.5); foto("buscar"); ver(".*Tigre e Delta.*", "encuentra al escribir")
        abrir(5); pestana("Mais"); tocar("Idioma.*", y: 1.5); tocar("Español", y: 5); foto("espanol"); ver("Paseos", "cambia a español")
    }
    /// Se corre con la copia de la web apagada: es lo más parecido a quedarse sin señal en el simulador.
    func testSinRed() {
        abrir(6); foto("sin-red-arranque"); ver("Os mais procurados|Los más buscados", "la portada abre sin conexión"); foto("sin-red-portada")
        tocar("Viagem|Viaje", y: 2, ultimo: true); tocar("Voucher", y: 5); foto("sin-red-voucher"); ver(".*City Tour.*", "el voucher abre sin conexión"); tocar("Voltar|Volver", y: 2)
        tocar("Passeios|Paseos", y: 3, ultimo: true); tocar("Palacio Tango.*", y: 6); foto("sin-red-paseo"); ver("Sem conexão|Sin conexión", "aviso sin conexión")
    }
}
