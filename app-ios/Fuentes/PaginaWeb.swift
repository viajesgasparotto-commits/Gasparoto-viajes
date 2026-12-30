import UIKit
import WebKit

/// La pantalla que tiene adentro una página.
@MainActor protocol Casa: UIViewController {
    func enlace(_ p: PaginaWeb, _ u: URL) -> Bool
    func datos(_ p: PaginaWeb, url: String, titulo: String, foto: String, precio: Double, wa: String)
    func ventana(_ p: PaginaWeb, abierta: Bool, fotos: Bool)
    func ficha(_ p: PaginaWeb, armada: Bool)
    func bajada(_ p: PaginaWeb, _ y: CGFloat)
    func lista(_ p: PaginaWeb)
    func pagada(_ p: PaginaWeb)
    func pedido(_ p: PaginaWeb, _ que: String, _ j: [String: Any])
}
extension Casa {
    func ventana(_ p: PaginaWeb, abierta: Bool, fotos: Bool) {}
    func ficha(_ p: PaginaWeb, armada: Bool) {}
    func bajada(_ p: PaginaWeb, _ y: CGFloat) {}
    func lista(_ p: PaginaWeb) {}
    func pagada(_ p: PaginaWeb) {}
    func pedido(_ p: PaginaWeb, _ que: String, _ j: [String: Any]) {}
}

/// Una página de la web (o una pantalla propia) con su silueta de carga, el aviso sin conexión y el puente con app.js.
@MainActor final class PaginaWeb: UIView, WKNavigationDelegate, WKUIDelegate {
    let web: WKWebView
    private weak var casa: Casa?
    private let silueta: Silueta
    private var aviso: AvisoVista?, miraScroll: NSKeyValueObservation?
    private var url: URL
    private var fallo = false, guardada = false, esperaFicha = false, cargando = false

    init(casa: Casa, ficha: Bool, conTirar: Bool) {
        self.casa = casa; url = URL(string: Config.web)!; silueta = Silueta(ficha: ficha)
        let c = WKWebViewConfiguration(), g = c.userContentController
        c.allowsInlineMediaPlayback = true; c.applicationNameForUserAgent = "Version/17.0 Mobile/15E148 Safari/604.1 GasparottoApp/\(Config.version)"
        c.dataDetectorTypes = []
        let letra = Int((UIFontMetrics.default.scaledValue(for: 100)).rounded()) // respeta la letra grande del celular, hasta donde el diseño aguanta
        let antes = "window.__gvLetra=\(min(max(letra, 90), 130));" + Self.archivo("ios.js") + "\n" + "window.__gvFichaCss=\(Self.comillas(Self.archivo("assets/ficha.css")));" + Self.archivo("assets/app.js") + "\n" + Self.archivo("assets/ficha.js")
        g.addUserScript(WKUserScript(source: antes, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: c)
        super.init(frame: .zero)
        g.add(Puente(self), name: "GVApp")
        backgroundColor = .white; web.isOpaque = false; web.backgroundColor = .white; web.scrollView.backgroundColor = .white
        web.navigationDelegate = self; web.uiDelegate = self; web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never; web.scrollView.showsVerticalScrollIndicator = false; web.scrollView.showsHorizontalScrollIndicator = false
        if #available(iOS 16.4, *) { web.isInspectable = Config.prueba || Config.apurada }
        for v in [web, silueta] { v.frame = bounds; v.autoresizingMask = [.flexibleWidth, .flexibleHeight]; addSubview(v) }
        silueta.isHidden = true
        if conTirar { let r = UIRefreshControl(); r.tintColor = .marca; r.addTarget(self, action: #selector(tirar), for: .valueChanged); web.scrollView.refreshControl = r }
        miraScroll = web.scrollView.observe(\.contentOffset) { [weak self] s, _ in MainActor.assumeIsolated { if let self { self.casa?.bajada(self, s.contentOffset.y) } } }
    }
    required init?(coder: NSCoder) { fatalError() }

    // ---- Archivos de la app
    private static func archivo(_ n: String) -> String { Bundle.main.url(forResource: n, withExtension: nil).flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? "" }
    private static func comillas(_ s: String) -> String { (try? JSONSerialization.data(withJSONObject: [s])).map { String(String(decoding: $0, as: UTF8.self).dropFirst().dropLast()) } ?? "\"\"" }
    private static func incrustar(_ n: String, _ tipo: String) -> String { "data:\(tipo);base64," + ((Bundle.main.url(forResource: "assets/pantallas/" + n, withExtension: nil).flatMap { try? Data(contentsOf: $0) })?.base64EncodedString() ?? "") }
    private static var armadas: [String: String] = [:]
    /// Pantalla propia en una sola pieza: iOS no deja contestar direcciones https desde la app, así que estilos, letras y foto van adentro.
    private static func propia(_ n: String) -> String {
        if let h = armadas[n] { return h }
        var css = archivo("assets/pantallas/app.css"), h = archivo("assets/pantallas/\(n).html")
        for f in ["besley-latin-wght-normal.woff2", "familjen-grotesk-latin-wght-normal.woff2"] { css = css.replacingOccurrences(of: "url(\(f))", with: "url(\(incrustar(f, "font/woff2")))") }
        h = h.replacingOccurrences(of: "<link rel=\"stylesheet\" href=\"app.css\">", with: "<style>\(css)</style>").replacingOccurrences(of: "src=\"ciudad.webp\"", with: "src=\"\(incrustar("ciudad.webp", "image/webp"))\"")
        for j in ["comun", "inicio", "paseos"] { h = h.replacingOccurrences(of: "<script src=\"\(j).js\"></script>", with: "<script>\(archivo("assets/pantallas/\(j).js"))</script>") }
        armadas[n] = h; return h
    }

    // ---- Lo que usa la pantalla
    func abrir(_ u: URL) {
        url = u; fallo = false; guardada = false; cargando = true; esperaFicha = Sitio.paseo(u); aviso?.isHidden = true
        if Sitio.entero(u).hasPrefix("/_app/") { esperaFicha = false; web.loadSimulatedRequest(URLRequest(url: u), responseHTML: Self.propia(Sitio.seccion(u) == Sitio.paseos ? "paseos" : "inicio")); return }
        silueta.mostrar(); web.load(URLRequest(url: u))
    }
    func recargar() { if fallo || guardada || web.url == nil || esPropia { abrir(web.url ?? url) } else { web.reload() } }
    private var esPropia: Bool { Sitio.entero(web.url ?? url).hasPrefix("/_app/") }
    func js(_ c: String, _ r: ((Any?) -> Void)? = nil) { web.evaluateJavaScript(c) { v, _ in r?(v) } }
    var direccion: URL { fallo ? url : web.url ?? url }
    func atras() -> Bool { guard !fallo, !guardada, web.canGoBack else { return false }; web.goBack(); return true }
    func margen(arriba: CGFloat, abajo: CGFloat) {
        if web.scrollView.contentInset.bottom != abajo { web.scrollView.contentInset.bottom = abajo }
        if let r = web.scrollView.refreshControl, r.bounds.origin.y != -arriba { r.bounds.origin.y = -arriba }
        js("window.gvArriba&&gvArriba(\(Int(arriba.rounded())))")
    }
    /// Al tirar para abajo se piden los precios de nuevo aunque sean recientes.
    @objc private func tirar() { js("(function(){var k='lista_'+LG,g=guardado(k);if(g){g.t=0;guardar(k,g)}})()") { [weak self] _ in self?.recargar() } }

    private func mostrarPagina() { cargando = false; silueta.ocultar(); aviso?.isHidden = true; web.scrollView.refreshControl?.endRefreshing(); casa?.lista(self) }
    private func mostrarAviso() {
        fallo = true; cargando = false
        if aviso == nil { let a = AvisoVista { [weak self] in guard let self else { return }; self.abrir(self.url) }; a.frame = bounds; a.autoresizingMask = [.flexibleWidth, .flexibleHeight]; addSubview(a); aviso = a }
        aviso?.isHidden = false; silueta.ocultar(); web.scrollView.refreshControl?.endRefreshing(); casa?.lista(self)
    }

    // ---- Mensajes de app.js
    fileprivate func mensaje(_ s: String) {
        guard let j = (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? [String: Any], let casa, let t = j["t"] as? String else { return }
        let x: (String) -> String = { j[$0] as? String ?? "" }, n: (String) -> Int = { Int(Red.numero(j[$0])) }, si: (String) -> Bool = { (j[$0] as? NSNumber)?.boolValue ?? false }
        switch t {
        case "pagina":
            casa.datos(self, url: x("url"), titulo: x("titulo").split(whereSeparator: \.isWhitespace).joined(separator: " "), foto: x("foto"), precio: Red.numero(j["precio"]), wa: x("wa"))
            if !esperaFicha, !esPropia { mostrarPagina() }
        case "ficha": casa.ficha(self, armada: si("v")); if esperaFicha { esperaFicha = false; DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) { [weak self] in self?.mostrarPagina() } }
        case "ventana": casa.ventana(self, abierta: si("v"), fotos: si("fotos"))
        case "copiar": UIPasteboard.general.string = x("s"); Vibrar.medio()
        case "buscar", "favorito", "whatsapp": casa.pedido(self, t, j)
        case "resena": Avisos.guardarResena(x("url"))
        case "empezo": Avisos.dejada(url: x("url"), titulo: x("titulo"))
        case "reserva": if Reservas.caja.nueva(j) != nil { Avisos.termino() }
        case "estado":
            guard n("id") > 0, Reservas.caja.estado(n("id"), x("v")) else { return }
            guard x("v") == Reserva.pagada, let r = Reservas.caja.una(n("id")) else { Avisos.olvidar(n("id")); return }
            Avisos.recordar(r); if UIApplication.shared.applicationState == .active { Vibrar.bien(); casa.pagada(self) } else { Avisos.pagada(r) }
        case "calendario": if let r = Reservas.caja.una(n("id")) { Fuera.calendario(casa, r) }
        case "imprimir":
            let i = UIPrintInteractionController.shared, d = UIPrintInfo(dictionary: nil); d.outputType = .general; d.jobName = "voucher-gasparotto"; i.printInfo = d
            i.printFormatter = web.viewPrintFormatter(); i.present(animated: true)
        default: break
        }
    }

    // ---- Navegación
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) { d(decidir(a) ? .allow : .cancel) }
    private func decidir(_ a: WKNavigationAction) -> Bool {
        guard let u = a.request.url else { return false }
        if let f = a.targetFrame, !f.isMainFrame { return ["https", "http", "about", "blob", "data"].contains(u.scheme ?? "") }
        if !Sitio.propia(u) || Sitio.camino(u).hasPrefix("/admin") {
            if u.scheme == "about" { return true }
            if let casa { Fuera.abrir(casa, u) }; return false
        }
        if a.targetFrame != nil {
            if cargando || a.navigationType == .reload || a.navigationType == .backForward { return true }
            if u.fragment != nil, sinMarca(u) == sinMarca(direccion) { return true } // un salto dentro de la misma página
        }
        if casa?.enlace(self, u) == true { return false }
        if a.targetFrame == nil { abrir(u); return false }
        return true
    }
    private func sinMarca(_ u: URL) -> String { u.absoluteString.components(separatedBy: "#")[0] }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { nil } // no hay pestañas: ya lo resolvió "decidir"
    func webView(_ w: WKWebView, didCommit n: WKNavigation!) { fallo = false; url = w.url ?? url; if esPropia { cargando = false } }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { esperaFicha = false; mostrarPagina() }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { falla(e) }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { falla(e) }
    private func falla(_ e: Error) {
        let e = e as NSError; if e.code == NSURLErrorCancelled || e.domain == "WebKitErrorDomain" { return }
        let u = (e.userInfo[NSURLErrorFailingURLErrorKey] as? URL) ?? url
        if let h = Reservas.caja.voucherGuardado(u) { guardada = true; esperaFicha = false; web.loadSimulatedRequest(URLRequest(url: u), responseHTML: h); return } // voucher sin conexión
        url = u; mostrarAviso()
    }
    // Si iOS le saca la memoria a la página, se vuelve a cargar en vez de quedar en blanco.
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { abrir(url) }

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler c: @escaping @MainActor @Sendable () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in c() }); presentar(a) { c() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler c: @escaping @MainActor @Sendable (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: L("no"), style: .cancel) { _ in c(false) }); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in c(true) }); presentar(a) { c(false) }
    }
    private func presentar(_ a: UIAlertController, siNo: () -> Void) { if let casa, casa.presentedViewController == nil { casa.present(a, animated: true) } else { siNo() } }
}

/// Recibe los mensajes sin retener la página, y solo los de la propia web.
private final class Puente: NSObject, WKScriptMessageHandler {
    private weak var pagina: PaginaWeb?
    init(_ p: PaginaWeb) { pagina = p }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, Sitio.propia(m.frameInfo.request.url ?? m.webView?.url), let s = m.body as? String else { return }
        pagina?.mensaje(s)
    }
}

/// Silueta de la página mientras carga: se ve algo enseguida en lugar de una pantalla en blanco.
final class Silueta: UIView {
    private let ficha: Bool, formas = CAShapeLayer(), brillo = CAGradientLayer()
    init(ficha: Bool) {
        self.ficha = ficha; super.init(frame: .zero); backgroundColor = .white
        brillo.colors = [UIColor.niebla.cgColor, UIColor(0xF6F9FC).cgColor, UIColor.niebla.cgColor]; brillo.startPoint = CGPoint(x: 0, y: 0.5); brillo.endPoint = CGPoint(x: 1, y: 0.5)
        brillo.mask = formas; layer.addSublayer(brillo)
    }
    required init?(coder: NSCoder) { fatalError() }
    override func layoutSubviews() {
        super.layoutSubviews()
        CATransaction.begin(); CATransaction.setDisableActions(true); defer { CATransaction.commit() }
        brillo.frame = bounds; formas.frame = bounds; let w = bounds.width, p = UIBezierPath()
        func caja(_ x: CGFloat, _ y: CGFloat, _ a: CGFloat, _ h: CGFloat, _ r: CGFloat) { p.append(UIBezierPath(roundedRect: CGRect(x: x, y: y, width: max(a, 0), height: h), cornerRadius: r)) }
        if ficha { // foto de lado a lado y el texto debajo
            let f = min(w * 0.78, 360) + 28, y = f + 28, g: CGFloat = 20, a = w - 40
            p.append(UIBezierPath(rect: CGRect(x: 0, y: 0, width: w, height: f))); caja(g, y, a * 0.8, 28, 6); caja(g, y + 42, a * 0.5, 16, 5)
            for i in 0..<3 { caja(g, y + 78 + CGFloat(i) * 26, a * (i == 2 ? 0.6 : 1), 15, 5) }
            for i in 0..<4 { caja(g + CGFloat(i) * 102, y + 200, 92, 68, 10) }
        } else {
            var y: CGFloat = 32; while y < bounds.height { caja(16, y, w - 32, 200, 10); caja(16, y + 216, (w - 32) * 0.6, 20, 6); caja(16, y + 248, (w - 32) * 0.4, 14, 5); y += 300 }
        }
        formas.path = p.cgPath
    }
    func mostrar() {
        layer.removeAllAnimations(); alpha = 1; isHidden = false
        guard !UIAccessibility.isReduceMotionEnabled else { return }
        let a = CABasicAnimation(keyPath: "locations"); a.fromValue = [-0.6, -0.3, 0]; a.toValue = [1, 1.3, 1.6]; a.duration = 1.3; a.repeatCount = .infinity; brillo.add(a, forKey: "brillo")
    }
    func ocultar() { guard !isHidden, alpha == 1 else { return }; UIView.animate(withDuration: 0.18, animations: { self.alpha = 0 }) { _ in self.isHidden = true; self.brillo.removeAllAnimations() } }
}
