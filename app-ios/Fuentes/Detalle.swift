import UIKit

/// Un paseo, una nota del blog, el voucher o cualquier otra página, por encima de las secciones.
@MainActor final class Detalle: UIViewController, Casa {
    private let techo = UIView(), raya = UIView(), titulo = UILabel(), fondoTecho = UIView()
    private var volver = UIButton(), corazon = UIButton(), compartir = UIButton()
    private var pagina: PaginaWeb!
    private var url: URL, foto = "", precio = 0.0, wa = ""
    private var sobre: Bool, abierta = false, fotos = false, teclado: CGFloat = 0, oscura = true
    private weak var tabs: Pestanas?

    init(_ u: URL, _ t: Pestanas?) { url = u; sobre = Sitio.paseo(u); tabs = t; super.init(nibName: nil, bundle: nil); hidesBottomBarWhenPushed = true }
    required init?(coder: NSCoder) { fatalError() }

    /// La página ya viene cargando mientras entra la pantalla.
    override func viewDidLoad() {
        super.viewDidLoad(); view.backgroundColor = .white
        pagina = PaginaWeb(casa: self, ficha: sobre, conTirar: false); view.addSubview(pagina); view.addSubview(techo)
        fondoTecho.backgroundColor = .white; raya.backgroundColor = .linea; titulo.font = Letra.ui("GvFamiljen-SemiBold", 17, tope: 1.15); titulo.textColor = .tinta; titulo.alpha = 0
        volver = boton("chevron.backward", L("volver")) { [weak self] in self?.salir() }
        corazon = boton("heart", L("guardar")) { [weak self] in self?.favorito() }
        compartir = boton("square.and.arrow.up", L("compartir")) { [weak self] in guard let self else { return }; Fuera.compartir(self, [self.limpia], desde: self.compartir) }
        for v in [fondoTecho, raya, titulo, volver, corazon, compartir] { techo.addSubview(v) }
        for n in [UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardWillHideNotification] { NotificationCenter.default.addObserver(self, selector: #selector(cambioTeclado), name: n, object: nil) }
        pintar(); pagina.abrir(url)
    }
    private func boton(_ s: String, _ t: String, _ f: @escaping () -> Void) -> UIButton {
        let b = UIButton(type: .system); b.setImage(UIImage(systemName: s, withConfiguration: UIImage.SymbolConfiguration(pointSize: 18, weight: .semibold)), for: .normal)
        b.tintColor = .tinta; b.accessibilityLabel = t; b.layer.cornerRadius = 22; b.layer.shadowOffset = CGSize(width: 0, height: 1); b.layer.shadowRadius = 5; b.addAction(UIAction { _ in f() }, for: .touchUpInside); return b
    }
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); acomodar() }
    override func viewWillAppear(_ a: Bool) { super.viewWillAppear(a); pintar() }
    override var preferredStatusBarStyle: UIStatusBarStyle { oscura ? .darkContent : .lightContent }
    private func salir() { navigationController?.popViewController(animated: true) }
    /// Con la reserva abierta no se sale deslizando el dedo: se perdería lo escrito.
    var dejaDeslizar: Bool { !abierta }

    // ---- Lugar de cada cosa
    private var alto: CGFloat { view.safeAreaInsets.top }
    private func acomodar() {
        let w = view.bounds.width, h = view.bounds.height
        techo.frame = CGRect(x: 0, y: 0, width: w, height: alto + 52); techo.isHidden = abierta
        fondoTecho.frame = techo.bounds; raya.frame = CGRect(x: 0, y: alto + 51.5, width: w, height: 0.5)
        volver.frame = CGRect(x: 12, y: alto + 4, width: 44, height: 44); compartir.frame = CGRect(x: w - 56, y: alto + 4, width: 44, height: 44); corazon.frame = CGRect(x: w - 108, y: alto + 4, width: 44, height: 44)
        let der = corazon.isHidden ? w - 64 : w - 116; titulo.frame = CGRect(x: 64, y: alto + 4, width: max(der - 64, 0), height: 44)
        view.backgroundColor = fotos ? .black : .white
        let y = abierta ? alto : sobre ? 0 : alto + 52, abajo = teclado > 0 ? teclado : view.safeAreaInsets.bottom
        let f = CGRect(x: 0, y: y, width: w, height: max(h - y - abajo, 0)); if pagina.frame != f { pagina.frame = f }
        if dicho != alto { dicho = alto; decirAlto() }; pintarBarra(pagina.web.scrollView.contentOffset.y)
    }
    private var dicho: CGFloat = -1
    private func decirAlto() { pagina.js("window.gvArriba&&gvArriba(\(Int(alto.rounded())))") }
    private func pintarBarra(_ y: CGFloat) {
        // Sobre la foto los botones flotan en círculos blancos; al bajar, la barra se vuelve blanca y aparece el nombre.
        func entre(_ v: CGFloat) -> CGFloat { max(0, min(1, v)) }
        let foto = min(view.bounds.width * 0.78, 360), a = sobre ? entre((y - foto + 90) / 60) : 1
        fondoTecho.alpha = a; raya.alpha = sobre ? a : entre(y / 24); titulo.alpha = entre((y - (sobre ? foto + 40 : 130)) / 40)
        for b in [volver, corazon, compartir] { b.backgroundColor = UIColor.white.withAlphaComponent(1 - a); b.layer.shadowOpacity = Float(0.18 * (1 - a)) }
        let o = abierta ? !fotos : a > 0.5; if o != oscura { oscura = o; setNeedsStatusBarAppearanceUpdate() }
    }
    @objc private func cambioTeclado(_ n: Notification) {
        let f = (n.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect) ?? .zero
        teclado = n.name == UIResponder.keyboardWillHideNotification || f.isEmpty ? 0 : max(0, view.bounds.maxY - view.convert(f, from: nil).minY)
        if teclado <= view.safeAreaInsets.bottom { teclado = 0 }
        UIView.animate(withDuration: (n.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double) ?? 0.25) { self.acomodar() }
    }

    // ---- Favorito y compartir
    private var esta: Bool { Favoritos.caja.esta(url.absoluteString) }
    /// Dirección para compartir: sin lo que agrega la web, salvo el voucher, que sin sus datos no abre.
    private var limpia: URL {
        let d = pagina.direccion; if Sitio.camino(d).hasPrefix("/api/") { return d }
        var c = URLComponents(url: d, resolvingAgainstBaseURL: true); c?.query = nil; c?.fragment = nil; return c?.url ?? d
    }
    private func pintar() {
        corazon.isHidden = !Sitio.paseo(url); let si = esta
        corazon.setImage(UIImage(systemName: si ? "heart.fill" : "heart", withConfiguration: UIImage.SymbolConfiguration(pointSize: 18, weight: .semibold)), for: .normal)
        corazon.tintColor = si ? .corazon : .tinta; corazon.accessibilityLabel = L(si ? "quitar" : "guardar")
    }
    private func favorito() {
        Vibrar.medio(); let estaba = esta
        if estaba { Favoritos.caja.sacar(url.absoluteString) } else { Favoritos.caja.poner(Favorito(url: limpia.absoluteString, titulo: titulo.text ?? "", foto: foto, precio: precio)) }
        pintar(); corazon.transform = CGAffineTransform(scaleX: 0.7, y: 0.7)
        UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.45, initialSpringVelocity: 4) { self.corazon.transform = .identity }
        Cartel.mostrar(en: view, L(estaba ? "quitado" : "guardado"), boton: estaba ? nil : L("ver"), sobre: 84) { [weak self] in self?.seccion(Sitio.favoritos) }
        if !estaba { Avisos.permiso() }
    }

    // ---- Casa
    private func seccion(_ s: Int, _ u: URL? = nil) { tabs?.irA(s, u); navigationController?.popToRootViewController(animated: true) }
    private func indice(_ c: String) -> Bool { c == "/blog/" || c.hasPrefix("/blog/categoria/") || c.hasPrefix("/blog/buscar/") }
    func enlace(_ p: PaginaWeb, _ u: URL) -> Bool {
        let s = Sitio.seccion(u); if s >= 0 { seccion(s, u); return true }
        let va = Sitio.camino(u), aca = Sitio.camino(p.direccion)
        if va == aca || (navigationController?.viewControllers.count ?? 0) > 6 || (indice(va) && indice(aca)) { return false } // buscador y categorías del blog: en la misma pantalla
        navigationController?.pushViewController(Detalle(u, tabs), animated: true); return true
    }
    func datos(_ p: PaginaWeb, url u: String, titulo t: String, foto f: String, precio pr: Double, wa w: String) {
        if let n = URL(string: u) { url = n }
        foto = f; precio = pr; titulo.text = t; pintar(); decirAlto(); acomodar()
    }
    func ventana(_ p: PaginaWeb, abierta a: Bool, fotos f: Bool) { abierta = a; fotos = f; acomodar() }
    func ficha(_ p: PaginaWeb, armada: Bool) { sobre = armada; acomodar() }
    func bajada(_ p: PaginaWeb, _ y: CGFloat) { if pagina != nil { pintarBarra(y) } }
    func pagada(_ p: PaginaWeb) { Avisos.permiso() }
}
