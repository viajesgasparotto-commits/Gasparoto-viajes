import EventKitUI
import SafariServices
import UIKit

/// Lo que no es de la web propia: WhatsApp, mapas y redes van a su app; Mercado Pago y el resto, a Safari por encima de la app (nunca dentro de una página nuestra).
@MainActor enum Fuera {
    private static let conApp = ["wa.me", "whatsapp.com", "instagram.com", "facebook.com", "tiktok.com", "youtube.com", "youtu.be", "maps.app.goo.gl", "goo.gl", "maps.google.com", "maps.apple.com"]

    static func abrir(_ vc: UIViewController, _ u: URL) {
        switch u.scheme?.lowercased() {
        case "https", "http":
            let h = u.host?.lowercased() ?? ""
            if conApp.contains(where: { h == $0 || h.hasSuffix("." + $0) }) || (h.hasSuffix("google.com") && u.path.hasPrefix("/maps")) { UIApplication.shared.open(u) }
            else { let s = SFSafariViewController(url: u); s.preferredControlTintColor = .marca; vc.present(s, animated: true) }
        case "tel", "mailto", "whatsapp": UIApplication.shared.open(u) { si in if !si { Cartel.mostrar(en: vc.view, L("sin_app")) } } // solo esquemas conocidos
        default: break
        }
    }

    static func compartir(_ vc: UIViewController, _ cosas: [Any], desde v: UIView? = nil) {
        let a = UIActivityViewController(activityItems: cosas, applicationActivities: nil); a.popoverPresentationController?.sourceView = v ?? vc.view; vc.present(a, animated: true)
    }

    static func calendario(_ vc: UIViewController, _ r: Reserva) {
        guard let t = r.cuando("12:00") else { return }
        let b = EKEventStore(), mostrar = { @MainActor in
            let e = EKEvent(eventStore: b); e.title = r.titulo + " · Gasparotto Viajes"; e.notes = L("reserva_n", r.id) + "\n" + r.voucher
            e.startDate = t; e.endDate = t + 7200; e.isAllDay = !r.conHora; if r.conHora { e.timeZone = Reserva.buenosAires }
            let c = EKEventEditViewController(); c.eventStore = b; c.event = e; c.editViewDelegate = Cierre.uno; vc.present(c, animated: true)
        }
        if #available(iOS 17, *) { mostrar() } else { // desde iOS 17 esta pantalla no necesita permiso
            b.requestAccess(to: .event) { si, _ in Task { @MainActor in if si { mostrar() } } }
        }
    }
    private final class Cierre: NSObject, @preconcurrency EKEventEditViewDelegate {
        static let uno = Cierre()
        @MainActor func eventEditViewController(_ c: EKEventEditViewController, didCompleteWith a: EKEventEditViewAction) { c.dismiss(animated: true) }
    }
}

/// Cartelito de abajo: "Salvo nos favoritos · Ver".
final class Cartel: UIView {
    private var accion: (() -> Void)?
    static func mostrar(en v: UIView, _ texto: String, boton: String? = nil, sobre: CGFloat = 16, _ accion: (() -> Void)? = nil) {
        v.subviews.filter { $0 is Cartel }.forEach { $0.removeFromSuperview() }
        let c = Cartel(); c.accion = accion; c.backgroundColor = .tinta; c.layer.cornerRadius = 12; c.layer.cornerCurve = .continuous
        let t = UILabel(); t.text = texto; t.textColor = .white; t.font = Letra.ui("GvFamiljen-Medium", 16); t.numberOfLines = 2; t.adjustsFontForContentSizeCategory = true
        let s = UIStackView(arrangedSubviews: [t]); s.alignment = .center; s.spacing = 12; s.translatesAutoresizingMaskIntoConstraints = false; c.addSubview(s)
        if let boton { let b = UIButton(type: .system); b.setTitle(boton, for: .normal); b.setTitleColor(UIColor(0x9CD0F5), for: .normal); b.titleLabel?.font = Letra.ui("GvFamiljen-SemiBold", 16); b.setContentHuggingPriority(.required, for: .horizontal); b.setContentCompressionResistancePriority(.required, for: .horizontal); b.addAction(UIAction { _ in c.accion?(); c.sacar() }, for: .touchUpInside); s.addArrangedSubview(b); b.heightAnchor.constraint(greaterThanOrEqualToConstant: 48).isActive = true }
        c.translatesAutoresizingMaskIntoConstraints = false; v.addSubview(c)
        NSLayoutConstraint.activate([s.leadingAnchor.constraint(equalTo: c.leadingAnchor, constant: 16), s.trailingAnchor.constraint(equalTo: c.trailingAnchor, constant: -16), s.topAnchor.constraint(equalTo: c.topAnchor), s.bottomAnchor.constraint(equalTo: c.bottomAnchor), c.heightAnchor.constraint(greaterThanOrEqualToConstant: 50),
            c.leadingAnchor.constraint(equalTo: v.leadingAnchor, constant: 12), c.trailingAnchor.constraint(equalTo: v.trailingAnchor, constant: -12), c.bottomAnchor.constraint(equalTo: v.safeAreaLayoutGuide.bottomAnchor, constant: -sobre)])
        c.alpha = 0; c.transform = CGAffineTransform(translationX: 0, y: 12); UIView.animate(withDuration: 0.2) { c.alpha = 1; c.transform = .identity }
        UIAccessibility.post(notification: .announcement, argument: texto)
        DispatchQueue.main.asyncAfter(deadline: .now() + 3.5) { [weak c] in c?.sacar() }
    }
    private func sacar() { UIView.animate(withDuration: 0.2, animations: { self.alpha = 0 }) { _ in self.removeFromSuperview() } }
}

/// Pantalla sin conexión.
final class AvisoVista: UIView {
    init(_ otra: @escaping () -> Void) {
        super.init(frame: .zero); backgroundColor = .white
        let i = UIImageView(image: UIImage(systemName: "wifi.slash", withConfiguration: UIImage.SymbolConfiguration(pointSize: 34, weight: .medium))); i.tintColor = .marca; i.contentMode = .center; i.backgroundColor = .niebla; i.layer.cornerRadius = 44; i.isAccessibilityElement = false
        func texto(_ s: String, _ f: UIFont, _ c: UIColor) -> UILabel { let l = UILabel(); l.text = s; l.font = f; l.textColor = c; l.numberOfLines = 0; l.textAlignment = .center; l.adjustsFontForContentSizeCategory = true; return l }
        var c = UIButton.Configuration.filled(); c.baseBackgroundColor = .marca; c.background.cornerRadius = 10; c.contentInsets = NSDirectionalEdgeInsets(top: 16, leading: 28, bottom: 16, trailing: 28)
        c.attributedTitle = AttributedString(L("reintentar"), attributes: AttributeContainer([.font: Letra.ui("GvFamiljen-SemiBold", 17)]))
        let b = UIButton(configuration: c, primaryAction: UIAction { _ in otra() })
        let s = UIStackView(arrangedSubviews: [i, texto(L("sin_red"), Letra.ui("GvBesley-Bold", 22), .tinta), texto(L("sin_red_txt"), Letra.ui("GvFamiljen-Medium", 16), .gris), b])
        s.axis = .vertical; s.alignment = .center; s.spacing = 8; s.setCustomSpacing(24, after: i); s.setCustomSpacing(24, after: s.arrangedSubviews[2]); s.translatesAutoresizingMaskIntoConstraints = false; addSubview(s)
        NSLayoutConstraint.activate([i.widthAnchor.constraint(equalToConstant: 88), i.heightAnchor.constraint(equalToConstant: 88), s.centerYAnchor.constraint(equalTo: centerYAnchor), s.centerXAnchor.constraint(equalTo: centerXAnchor), s.widthAnchor.constraint(lessThanOrEqualTo: widthAnchor, constant: -64), s.widthAnchor.constraint(lessThanOrEqualToConstant: 340)])
    }
    required init?(coder: NSCoder) { fatalError() }
}
