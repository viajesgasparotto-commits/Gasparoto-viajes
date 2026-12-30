import Foundation

/// Direcciones de la web: cuáles son propias y a qué parte de la app corresponden.
enum Sitio {
    static let inicio = 0, paseos = 1, favoritos = 2, viaje = 3, mas = 4
    private static let web = URL(string: Config.web)!

    static func propia(_ u: URL?) -> Bool {
        guard let u else { return false }
        return u.scheme?.lowercased() == web.scheme && u.host?.lowercased() == web.host && u.port == web.port
    }

    /// Camino tal cual, con la barra final (URL.path la saca).
    static func entero(_ u: URL) -> String { let p = URLComponents(url: u, resolvingAgainstBaseURL: true)?.path ?? ""; return p.isEmpty ? "/" : p }

    /// Camino sin el idioma: /es/paquetes/ → /paquetes/
    static func camino(_ u: URL) -> String {
        let p = entero(u)
        if p == "/es" || p == "/en" { return "/" }
        return p.hasPrefix("/es/") || p.hasPrefix("/en/") ? String(p.dropFirst(3)) : p
    }

    /// Sección del menú de abajo, o -1 si es una página que se abre por encima.
    static func seccion(_ u: URL) -> Int {
        let p = camino(u)
        if p.hasPrefix("/_app/") { return p.hasSuffix("/paseos") ? paseos : inicio }
        if p == "/" { return inicio }
        return p == "/paquetes/" || p.hasPrefix("/paquetes/categoria/") || p == "/servicios/" ? paseos : -1
    }

    /// Página de un paseo: /paquetes/<nombre>/
    static func paseo(_ u: URL) -> Bool { seccion(u) < 0 && camino(u).hasPrefix("/paquetes/") }

    /// El blog y la privacidad tienen una sola dirección; el resto lleva el idioma adelante.
    static func url(_ camino: String) -> URL {
        let una = camino.hasPrefix("/blog/") || camino.hasPrefix("/privacidade/")
        return URL(string: Config.web + (una ? "" : Idioma.ruta) + camino) ?? web
    }

    /// Pantalla propia (assets/pantallas) de una sección. No existe en la web: la arma la app (PaginaWeb).
    static func raiz(_ s: Int, categoria c: String = "") -> URL {
        URL(string: "\(Config.web)/_app/\(Idioma.actual)/\(s == paseos ? "paseos" : "inicio")" + (c.isEmpty ? "" : "#c=" + codificar(c)))!
    }

    /// Categoría de una dirección de la web, para abrirla en la pantalla de paseos: "show-de-tango", "k:paquete" o vacío.
    static func categoria(_ u: URL) -> String {
        let p = camino(u)
        if p.hasPrefix("/paquetes/categoria/") { return p.dropFirst(20).replacingOccurrences(of: "/", with: "") }
        return consulta(u, "tipo") == "paquete" ? "k:paquete" : ""
    }

    static func consulta(_ u: URL, _ k: String) -> String? { URLComponents(url: u, resolvingAgainstBaseURL: true)?.queryItems?.first { $0.name == k }?.value }
    static func codificar(_ s: String) -> String { s.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-._~"))) ?? "" }
}
