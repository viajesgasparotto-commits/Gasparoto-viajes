import SwiftUI

/// Paseo guardado con el corazón. El precio es el "a partir de" en reales de la página y se renueva al abrir la lista y una vez por día.
struct Favorito: Codable, Identifiable, Equatable {
    var url: String, titulo: String, foto: String, precio: Double, antes: Double = 0 // antes: lo que costaba, si bajó
    var id: String { url }
}

@MainActor final class Favoritos: ObservableObject {
    static let caja = Favoritos()
    @Published private(set) var todos: [Favorito]
    private var renovado = Date.distantPast
    private init() { todos = (UserDefaults.standard.data(forKey: "favoritos").flatMap { try? JSONDecoder().decode([Favorito].self, from: $0) }) ?? [] }
    private func escribir() { UserDefaults.standard.set(try? JSONEncoder().encode(todos), forKey: "favoritos") }
    /// El mismo paseo en otro idioma cuenta como el mismo.
    private static func clave(_ u: String) -> String { URL(string: u).map(Sitio.camino) ?? u }

    func esta(_ u: String) -> Bool { let c = Favoritos.clave(u); return todos.contains { Favoritos.clave($0.url) == c } }
    func poner(_ f: Favorito, en lugar: Int = 0) {
        let c = Favoritos.clave(f.url); todos.removeAll { Favoritos.clave($0.url) == c }
        todos.insert(f, at: min(max(lugar, 0), todos.count)); if todos.count > 100 { todos.removeLast(todos.count - 100) }
        escribir(); Task { await Fotos.guardar(f.foto) }
        if Config.apurada { Task { try? await Task.sleep(nanoseconds: 20_000_000_000); await Avisos.precios(ya: true) } }
    }
    func sacar(_ u: String) { let c = Favoritos.clave(u); todos.removeAll { Favoritos.clave($0.url) == c }; escribir() }

    /// Vuelve a leer los precios. Devuelve los que bajaron.
    @discardableResult func renovar(cada: TimeInterval) async -> [Favorito] {
        guard Date().timeIntervalSince(renovado) > cada else { return [] }
        renovado = Date(); var bajaron: [Favorito] = []
        for f in todos.prefix(15) {
            guard let h = try? await Red.leer(f.url) else { continue }
            let hoy = Red.precio(h); guard hoy > 0, hoy != f.precio, let i = todos.firstIndex(where: { $0.url == f.url }) else { continue }
            let bajo = f.precio > 0 && hoy < f.precio - 0.5
            todos[i].antes = bajo ? f.precio : 0; todos[i].precio = hoy; escribir(); if bajo { bajaron.append(todos[i]) }
        }
        return bajaron
    }
}

/// Fotos de los favoritos: se bajan una vez y quedan en el celular, así se ven también sin conexión.
enum Fotos {
    private static let memoria = NSCache<NSString, UIImage>()
    private static func archivo(_ u: String) -> URL { carpeta("fotos").appendingPathComponent(String(u.utf8.reduce(UInt64(5381)) { $0 &* 33 ^ UInt64($1) }, radix: 36)) }
    static func guardar(_ u: String) async {
        guard let url = URL(string: u), Sitio.propia(url), !FileManager.default.fileExists(atPath: archivo(u).path), let d = await Red.bajar(url), UIImage(data: d) != nil else { return }
        try? d.write(to: archivo(u), options: .atomic)
    }
    static func leer(_ u: String) async -> UIImage? {
        if let i = memoria.object(forKey: u as NSString) { return i }
        await guardar(u)
        guard let i = UIImage(contentsOfFile: archivo(u).path) else { return nil }
        let chica = await i.byPreparingThumbnail(ofSize: CGSize(width: 1200, height: 1200 * i.size.height / max(i.size.width, 1))) ?? i
        memoria.setObject(chica, forKey: u as NSString); return chica
    }
}
struct Foto: View {
    let url: String
    @State private var imagen: UIImage?
    var body: some View {
        Color.niebla.overlay { if let imagen { Image(uiImage: imagen).resizable().scaledToFill().transition(.opacity) } }.clipped()
            .task(id: url) { let i = await Fotos.leer(url); withAnimation(.easeOut(duration: 0.18)) { imagen = i } }.accessibilityHidden(true)
    }
}
