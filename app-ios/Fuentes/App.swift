import UIKit
import UserNotifications

@main final class App: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self; Avisos.registrar(); Avisos.abrio(); return true
    }
    func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: "Principal", sessionRole: s.role); c.delegateClass = Escena.self; return c
    }
    /// Con la app abierta también se muestran, salvo el recordatorio de una reserva que está haciendo.
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { n.request.identifier == "dejada" ? [] : [.banner, .list, .sound] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        let d = r.notification.request.content.userInfo
        await Escena.entrada(url: (d["url"] as? String).flatMap(URL.init(string:)), seccion: d["seccion"] as? Int ?? 0, novedad: d["novedad"] as? Int ?? 0)
    }
}

final class Escena: UIResponder, UIWindowSceneDelegate, UINavigationControllerDelegate, UIGestureRecognizerDelegate {
    var window: UIWindow?
    private static weak var una: Escena?
    private var nav: UINavigationController!, tabs: Pestanas!

    func scene(_ s: UIScene, willConnectTo sesion: UISceneSession, options o: UIScene.ConnectionOptions) {
        guard let s = s as? UIWindowScene else { return }
        Escena.una = self; window = UIWindow(windowScene: s); window?.tintColor = .marca; montar(); window?.makeKeyAndVisible()
        if let u = o.userActivities.first?.webpageURL { entrar(u) }
        if let a = o.shortcutItem { acceso(a.type) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { [weak self] in if let t = self?.nav { Avisos.ofrecer(t) } }
    }
    private func montar() {
        tabs = Pestanas(); nav = Navegacion(rootViewController: tabs); nav.isNavigationBarHidden = true; nav.interactivePopGestureRecognizer?.delegate = self
        if #available(iOS 26, *) { nav.interactiveContentPopGestureRecognizer?.isEnabled = false } // se cruza con los carruseles de fotos: queda el gesto desde el borde
        window?.rootViewController = nav
    }
    /// Vuelve a armar la app en el idioma elegido.
    static func armar() { guard let e = una, let w = e.window else { return }; UIView.transition(with: w, duration: 0.25, options: .transitionCrossDissolve) { e.montar() } }

    // Deslizar desde el borde para volver, aunque la barra de iOS esté escondida.
    func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool { nav.viewControllers.count > 1 && (nav.topViewController as? Detalle)?.dejaDeslizar != false }

    // ---- Entradas: enlaces de la web, accesos del ícono y notificaciones
    func scene(_ s: UIScene, continue a: NSUserActivity) { if let u = a.webpageURL { entrar(u) } }
    func windowScene(_ s: UIWindowScene, performActionFor a: UIApplicationShortcutItem, completionHandler c: @escaping (Bool) -> Void) { acceso(a.type); c(true) }
    private func entrar(_ u: URL) { if Sitio.propia(u) { limpiar(); tabs.abrir(u) } }
    private func acceso(_ t: String) { limpiar(); switch t { case "tango": tabs.abrir(camino: "/paquetes/categoria/show-de-tango/"); case "favoritos": tabs.irA(Sitio.favoritos); default: tabs.irA(Sitio.viaje) } }
    private func limpiar() { nav.dismiss(animated: false); nav.popToRootViewController(animated: false) }
    static func entrada(url: URL?, seccion: Int, novedad: Int) {
        if novedad > 0 { Avisos.abierta(novedad) }
        guard let e = una else { return }
        if seccion < 0 { if let r = Avisos.resena { UIApplication.shared.open(r) }; return }
        if let url { e.entrar(url) } else { e.limpiar(); e.tabs.irA(seccion) }
    }

    func sceneDidEnterBackground(_ s: UIScene) { Avisos.alSalir() }
    func sceneDidBecomeActive(_ s: UIScene) { Avisos.alEntrar(); tabs?.alVolver() }
}
final class Navegacion: UINavigationController {
    override var childForStatusBarStyle: UIViewController? { topViewController }
}
