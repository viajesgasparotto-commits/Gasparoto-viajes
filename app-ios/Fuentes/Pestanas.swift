import SwiftUI
import UIKit

/// Portada y paseos: pantallas propias (assets/pantallas, las mismas que en Android) que leen las páginas públicas de la web.
@MainActor final class Pantalla: UIViewController, Casa {
    let seccion: Int
    private(set) var pagina: PaginaWeb!
    private weak var tabs: Pestanas?
    private var primera: URL?, buscar = false, oscura: Bool

    init(_ s: Int, _ t: Pestanas) { seccion = s; tabs = t; oscura = s != Sitio.inicio; super.init(nibName: nil, bundle: nil) }
    required init?(coder: NSCoder) { fatalError() }
    override func viewDidLoad() {
        super.viewDidLoad(); view.backgroundColor = .white
        pagina = PaginaWeb(casa: self, ficha: false, conTirar: true); pagina.frame = view.bounds; pagina.autoresizingMask = [.flexibleWidth, .flexibleHeight]; view.addSubview(pagina)
        pagina.abrir(primera ?? Sitio.raiz(seccion))
    }
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); bordes() }
    override func viewWillAppear(_ a: Bool) { super.viewWillAppear(a); mostrar() }
    override var preferredStatusBarStyle: UIStatusBarStyle { oscura ? .darkContent : .lightContent } // en blanco sobre la foto de la portada
    private func bordes() { pagina.margen(arriba: view.safeAreaInsets.top, abajo: view.safeAreaInsets.bottom) }
    func mostrar() { guard isViewLoaded else { return }; marcar(); pagina.js("window.gvMostrar&&gvMostrar()") }

    /// Les cuenta a las pantallas propias qué paseos tienen el corazón.
    func marcar() {
        let l = Favoritos.caja.todos.compactMap { URL(string: $0.url)?.lastPathComponent }
        if isViewLoaded, let d = try? JSONSerialization.data(withJSONObject: l) { pagina.js("window.gvFavoritos&&gvFavoritos(\(String(decoding: d, as: UTF8.self)))") }
    }
    func categoria(_ u: URL?) {
        let c = u.map(Sitio.categoria) ?? ""
        if !isViewLoaded { primera = Sitio.raiz(seccion, categoria: c) } else { pagina.js("location.replace('#c=\(Sitio.codificar(c))')") }
    }
    /// Tocar la sección donde ya está: vuelve arriba; si ya estaba arriba, los paseos vuelven a "Todo".
    func arriba() { pagina.js("scrollY>4?scrollTo({top:0,behavior:'smooth'}):window.elegir&&elegir('')") }
    func enfocar() { if !isViewLoaded || pagina.web.isLoading { buscar = true; loadViewIfNeeded() } else { pagina.web.becomeFirstResponder(); pagina.js("window.gvBuscar&&gvBuscar()") } }

    // ---- Casa
    func enlace(_ p: PaginaWeb, _ u: URL) -> Bool { tabs?.abrir(u); return true }
    func datos(_ p: PaginaWeb, url: String, titulo: String, foto: String, precio: Double, wa: String) { if wa.hasPrefix("https://wa.me/") { Contacto.wa = wa } }
    func bajada(_ p: PaginaWeb, _ y: CGFloat) { let o = seccion != Sitio.inicio || y > 168; if o != oscura { oscura = o; setNeedsStatusBarAppearanceUpdate() } }
    func lista(_ p: PaginaWeb) {
        bordes(); marcar(); tabs?.listo()
        if buscar { buscar = false; DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in self?.enfocar() } }
    }
    func pedido(_ p: PaginaWeb, _ que: String, _ j: [String: Any]) {
        if que == "whatsapp" { Contacto.abrir(self); return }
        if que == "buscar" { tabs?.buscar(); return }
        let u = j["url"] as? String ?? ""; guard Sitio.propia(URL(string: u)) else { return }
        let estaba = Favoritos.caja.esta(u); Vibrar.medio()
        if estaba { Favoritos.caja.sacar(u) } else { Favoritos.caja.poner(Favorito(url: u, titulo: j["titulo"] as? String ?? "", foto: j["foto"] as? String ?? "", precio: Red.numero(j["precio"]))) }
        marcar(); Cartel.mostrar(en: view, L(estaba ? "quitado" : "guardado"), boton: estaba ? nil : L("ver"), sobre: 12) { [weak self] in self?.tabs?.irA(Sitio.favoritos) }
        if !estaba { Avisos.permiso() }
    }
}

@MainActor enum Contacto {
    static var wa: String { get { UserDefaults.standard.string(forKey: "wa") ?? "https://wa.me/541164199083" } set { UserDefaults.standard.set(newValue, forKey: "wa") } } // se actualiza con el número que muestra la web
    static func abrir(_ vc: UIViewController, _ texto: String? = nil) { if let u = URL(string: wa + (texto.map { "?text=" + Sitio.codificar($0) } ?? "")) { Fuera.abrir(vc, u) } }
}

/// Pantalla principal: cinco secciones con su menú abajo. Cada sección guarda dónde quedó el visitante.
@MainActor final class Pestanas: UITabBarController, UITabBarControllerDelegate {
    private lazy var portada = Pantalla(Sitio.inicio, self)
    private lazy var paseos = Pantalla(Sitio.paseos, self)
    let modelo = MasModelo()
    private var tapa: UIView?

    override func viewDidLoad() {
        super.viewDidLoad(); view.backgroundColor = .white; delegate = self; view.tintColor = .marca; tabBar.tintColor = .marca; tabBar.unselectedItemTintColor = .gris
        let f = UIFont(name: "GvFamiljen-SemiBold", size: 11) ?? .systemFont(ofSize: 11)
        let nativas: [UIViewController] = [Anfitrion(rootView: FavoritosVista(tabs: self)), Anfitrion(rootView: ViajeVista(tabs: self)), Anfitrion(rootView: MasVista(tabs: self, modelo: modelo))]
        viewControllers = [portada, paseos] + nativas
        let nombres = ["inicio", "paseos", "favoritos", "viaje", "mas"], iconos = ["house", "ticket", "heart", "suitcase", "ellipsis"]
        for (i, v) in viewControllers!.enumerated() {
            v.tabBarItem = UITabBarItem(title: L(nombres[i]), image: UIImage(systemName: iconos[i]), selectedImage: UIImage(systemName: i < 4 ? iconos[i] + ".fill" : iconos[i])); v.tabBarItem.setTitleTextAttributes([.font: f], for: .normal)
        }
        // La misma imagen de arranque, hasta que la portada está dibujada.
        let t = UIView(frame: view.bounds), i = UIImageView(image: UIImage(named: "Arranque")); t.backgroundColor = .white; t.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        i.center = CGPoint(x: t.bounds.midX, y: t.bounds.midY); i.autoresizingMask = [.flexibleTopMargin, .flexibleBottomMargin, .flexibleLeftMargin, .flexibleRightMargin]; t.addSubview(i); view.addSubview(t); tapa = t
        DispatchQueue.main.asyncAfter(deadline: .now() + 3.5) { [weak self] in self?.listo() }
    }
    func listo() { guard let t = tapa else { return }; tapa = nil; UIView.animate(withDuration: 0.22, delay: 0.1, animations: { t.alpha = 0 }) { _ in t.removeFromSuperview() } }
    override var childForStatusBarStyle: UIViewController? { selectedViewController }

    func tabBarController(_ t: UITabBarController, shouldSelect v: UIViewController) -> Bool {
        if v === selectedViewController { (v as? Pantalla)?.arriba(); return false }
        Vibrar.leve(); return true
    }
    override var selectedIndex: Int { didSet { setNeedsStatusBarAppearanceUpdate() } }

    func irA(_ s: Int, _ u: URL? = nil) { if s == Sitio.paseos, u != nil { paseos.categoria(u) }; selectedIndex = s }
    func buscar() { selectedIndex = Sitio.paseos; paseos.enfocar() }
    /// Una dirección de la web: a su sección o por encima.
    func abrir(_ u: URL) {
        let s = Sitio.seccion(u); if s >= 0 { irA(s, u); navigationController?.popToRootViewController(animated: true); return }
        navigationController?.pushViewController(Detalle(u, self), animated: true)
    }
    func abrir(camino c: String) { abrir(Sitio.url(c)) }
    func alVolver() { (selectedViewController as? Pantalla)?.mostrar() }

    /// La moneda la maneja la web (assets/moneda.js): si está apagada en el panel, la opción no aparece.
    func leerMoneda() {
        guard portada.isViewLoaded else { return }
        portada.pagina.js("(function(){var x=window.__GVFX;return x?(localStorage.getItem('gv_cur')||x.cur):''})()") { [weak self] v in self?.modelo.moneda = MasModelo.monedas.firstIndex { $0.0 == v as? String } }
    }
    func ponerMoneda(_ i: Int) {
        modelo.moneda = i; portada.pagina.js("localStorage.setItem('gv_cur','\(MasModelo.monedas[i].0)')") { [weak self] _ in guard let self else { return }; self.portada.pagina.recargar(); if self.paseos.isViewLoaded { self.paseos.pagina.recargar() } }
    }
}

/// Pantalla nativa dentro del menú.
@MainActor final class Anfitrion<V: View>: UIHostingController<V> { override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent } }
