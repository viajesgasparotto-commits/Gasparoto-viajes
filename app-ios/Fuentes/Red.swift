import Foundation

enum Red {
    struct Falla: Error {}
    private static let sesion: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 12; c.timeoutIntervalForResource = 25; c.requestCachePolicy = .reloadIgnoringLocalCacheData
        c.httpAdditionalHeaders = ["User-Agent": "GasparottoApp/\(Config.version) (iPhone)"]
        return URLSession(configuration: c)
    }()

    static func leer(_ u: String) async throws -> String {
        guard let url = URL(string: u) else { throw Falla() }
        let (d, r) = try await sesion.data(from: url)
        guard (r as? HTTPURLResponse)?.statusCode == 200, d.count < 3 << 20 else { throw Falla() }
        return String(decoding: d, as: UTF8.self)
    }
    static func json(_ u: String) async throws -> [String: Any] {
        guard let j = try JSONSerialization.jsonObject(with: Data(try await leer(u).utf8)) as? [String: Any] else { throw Falla() }
        return j
    }
    static func bajar(_ u: URL) async -> Data? {
        var p = URLRequest(url: u); p.setValue("image/webp,image/jpeg,image/png", forHTTPHeaderField: "Accept")
        guard let (d, r) = try? await sesion.data(for: p), (r as? HTTPURLResponse)?.statusCode == 200, d.count < 8 << 20 else { return nil }
        return d
    }
    /// Mensaje corto a la web; si no llega, no pasa nada.
    static func mandar(_ u: String, _ j: [String: Any]) async {
        guard let url = URL(string: u), let d = try? JSONSerialization.data(withJSONObject: j) else { return }
        var p = URLRequest(url: url); p.httpMethod = "POST"; p.httpBody = d; p.setValue("application/json", forHTTPHeaderField: "Content-Type")
        _ = try? await sesion.data(for: p)
    }

    /// Precio en reales que la página le informa a Google (el mismo dato que lee assets/app.js), o 0.
    static func precio(_ html: String) -> Double {
        for x in html.components(separatedBy: "<script type=\"application/ld+json\">").dropFirst() {
            guard let f = x.range(of: "</script>"), let j = try? JSONSerialization.jsonObject(with: Data(x[..<f.lowerBound].utf8)) else { continue }
            let p = precio(j); if p > 0 { return p }
        }
        return 0
    }
    private static func precio(_ j: Any) -> Double {
        if let l = j as? [Any] { for x in l { let p = precio(x); if p > 0 { return p } }; return 0 }
        guard let o = j as? [String: Any] else { return 0 }
        if let f = o["offers"] as? [String: Any], f["priceCurrency"] as? String == "BRL" { return numero(f["lowPrice"] ?? f["price"]) }
        return o["@graph"].map(precio) ?? 0
    }
    static func numero(_ v: Any?) -> Double { (v as? NSNumber)?.doubleValue ?? Double(v as? String ?? "") ?? 0 }
}
