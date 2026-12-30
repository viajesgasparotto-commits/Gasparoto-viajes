import SwiftUI
import UIKit

/// Lo que cambia entre la app que se entrega y las de prueba (sale de project.yml o del comando de compilación).
enum Config {
    static let web = dato("GVWeb") ?? "https://gasparottoviajes.com"
    static let apurada = dato("GVApurada") == "YES" // en las pruebas los avisos llegan en segundos
    static let prueba = dato("GVPrueba") == "YES" // no suma en la cuenta de celulares del panel
    static let version = dato("CFBundleShortVersionString") ?? "1"
    private static func dato(_ k: String) -> String? {
        guard let v = Bundle.main.object(forInfoDictionaryKey: k) as? String, !v.isEmpty else { return nil }
        return v
    }
}

// Los colores y las letras de la web (src/styles/tw.css)
extension UIColor {
    convenience init(_ hex: UInt32, _ a: CGFloat = 1) { self.init(red: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a) }
    static let marca = UIColor(0x0066A9), tinta = UIColor(0x0C1E38), gris = UIColor(0x566378), niebla = UIColor(0xE8F0F7)
    static let linea = UIColor(0x0C1E38, 0.12), corazon = UIColor(0x7F1D35), ok = UIColor(0x1A6B43)
}
extension Color {
    static let marca = Color(UIColor.marca), tinta = Color(UIColor.tinta), gris = Color(UIColor.gris), niebla = Color(UIColor.niebla)
    static let linea = Color(UIColor.linea), corazon = Color(UIColor.corazon), ok = Color(UIColor.ok)
}
enum Letra {
    static func titulo(_ t: CGFloat) -> Font { .custom("GvBesley-Bold", size: t, relativeTo: .title2) }
    static func media(_ t: CGFloat) -> Font { .custom("GvFamiljen-Medium", size: t, relativeTo: .body) }
    static func fuerte(_ t: CGFloat) -> Font { .custom("GvFamiljen-SemiBold", size: t, relativeTo: .body) }
    static func ui(_ n: String, _ t: CGFloat, tope: CGFloat = 1.3) -> UIFont { UIFontMetrics.default.scaledFont(for: UIFont(name: n, size: t) ?? .systemFont(ofSize: t, weight: .semibold), maximumPointSize: t * tope) }
}

/// Idioma de la app: el del celular, o el elegido en "Más". Los textos salen de los de Android (textos.py).
enum Idioma {
    static let todos = ["pt", "es", "en"], nombres = ["Português", "Español", "English"]
    static var actual: String {
        if let g = UserDefaults.standard.string(forKey: "idioma"), todos.contains(g) { return g }
        for l in Locale.preferredLanguages { let c = String(l.prefix(2)); if todos.contains(c) { return c } }
        return "en"
    }
    static var ruta: String { actual == "pt" ? "" : "/" + actual } // la web en portugués no lleva idioma en la dirección
    static var local: Locale { Locale(identifier: ["pt": "pt_BR", "es": "es_AR", "en": "en_US"][actual]!) }
    static func poner(_ i: String) { UserDefaults.standard.set(i, forKey: "idioma"); tabla = abrir() }
    fileprivate static var tabla = abrir()
    private static func abrir() -> Bundle { Bundle.main.path(forResource: actual, ofType: "lproj").flatMap(Bundle.init(path:)) ?? .main }
}
func L(_ k: String, _ a: CVarArg...) -> String {
    let t = Idioma.tabla.localizedString(forKey: k, value: nil, table: nil)
    return a.isEmpty ? t : String(format: t, locale: Idioma.local, arguments: a)
}
func plural(_ k: String, _ n: Int) -> String { L(k + (n == 1 ? "_one" : "_other"), n) }

enum Vibrar {
    @MainActor static func leve() { UISelectionFeedbackGenerator().selectionChanged() }
    @MainActor static func medio() { UIImpactFeedbackGenerator(style: .medium).impactOccurred() }
    @MainActor static func bien() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
}
