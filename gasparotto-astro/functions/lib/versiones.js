import { renombrarEnPaquetes } from "./bundle.js";
// Copias de notas y productos antes de cada cambio o borrado hecho desde el panel. Permiten volver atrás y recuperar lo borrado.
// Las del conector de Claude siguen en post_versions (mcp.js). Se guardan las últimas 10 por ficha.
const KEEP = 10;
// Lo que cambia solo, sin que nadie edite: no justifica una copia nueva.
const IGNORA = new Set(["updated_at", "updated_by", "home_order", "featured"]);
export const TIPOS = { posts: "/blog/", packages: "/paquetes/" };

export async function guardarVersion(db, kind, row, quien, motivo = "edición") {
  if (!row || !row.id) return;
  await db.prepare("INSERT INTO versiones (kind, ref_id, title, data, por, motivo) VALUES (?,?,?,?,?,?)")
    .bind(kind, row.id, String(row.title || "").slice(0, 200), JSON.stringify(row), String(quien || "").slice(0, 80), motivo).run();
  await db.prepare("DELETE FROM versiones WHERE kind=? AND ref_id=? AND id NOT IN (SELECT id FROM versiones WHERE kind=? AND ref_id=? ORDER BY id DESC LIMIT ?)").bind(kind, row.id, kind, row.id, KEEP).run().catch(() => {});
}
// Nombres de lo que cambió entre dos filas (para mostrar en la lista y para no guardar copias idénticas).
export const cambios = (a, b) => Object.keys(b).filter((c) => !IGNORA.has(c) && String(a[c] ?? "") !== String(b[c] ?? ""));

export async function listarVersiones(db, kind, id) {
  const rows = (await db.prepare("SELECT id, title, data, por, motivo, at FROM versiones WHERE kind=? AND ref_id=? ORDER BY id DESC").bind(kind, id).all()).results || [];
  let sig = await db.prepare(`SELECT * FROM ${kind} WHERE id=?`).bind(id).first();
  return rows.map((r) => {
    const d = JSON.parse(r.data), c = sig ? cambios(d, sig) : [];
    sig = d;
    return { id: r.id, por: r.por, motivo: r.motivo, at: r.at, cambio: c, antes: { title: d.title, seo_title: d.seo_title || "", price: d.price || "" } };
  });
}
// Papelera: la última copia de cada ficha borrada que todavía no volvió.
export const papelera = async (db) => (await db.prepare(
  `SELECT v.id, v.kind, v.ref_id, v.title, v.por, v.at FROM versiones v WHERE v.motivo='borrado'
   AND NOT EXISTS (SELECT 1 FROM posts p WHERE v.kind='posts' AND p.id=v.ref_id) AND NOT EXISTS (SELECT 1 FROM packages k WHERE v.kind='packages' AND k.id=v.ref_id)
   ORDER BY v.id DESC LIMIT 50`).all()).results || [];

// Vuelve una ficha a la copia. Si se había borrado, reaparece como borrador (para revisarla antes de mostrarla).
export async function restaurar(db, vid, quien, uid = 0) {
  const v = await db.prepare("SELECT * FROM versiones WHERE id=?").bind(vid).first();
  if (!v || !Object.hasOwn(TIPOS, v.kind)) return { error: "No existe esa copia.", status: 404 };
  const data = JSON.parse(v.data), have = (await db.prepare(`PRAGMA table_info(${v.kind})`).all()).results.map((c) => c.name);
  const cur = await db.prepare(`SELECT * FROM ${v.kind} WHERE id=?`).bind(v.ref_id).first();
  const otra = await db.prepare(`SELECT id FROM ${v.kind} WHERE slug=? AND id<>?`).bind(data.slug, v.ref_id).first();
  if (otra) return { error: "Otra ficha usa ahora esa dirección web. Cambiale la dirección a la otra y probá de nuevo.", status: 409 };
  data.updated_by = uid;
  if (!cur) {
    data.published = 0;
    const cols = have.filter((c) => c in data && c !== "updated_at");
    await db.prepare(`INSERT INTO ${v.kind} (${cols}) VALUES (${cols.map(() => "?")})`).bind(...cols.map((c) => data[c] ?? "")).run();
  } else {
    await guardarVersion(db, v.kind, cur, quien, "antes de restaurar");
    // Publicado, destacado y las reglas de reserva quedan como están hoy: restaurar un texto no puede abrir ni cerrar ventas.
    const NO = new Set(["id", "created_at", "created_by", "updated_at", "published", "featured", "home_order", "booking_enabled", "min_pax", "max_pax", "daily_capacity", "weekdays", "min_advance_days", "min_advance_hours", "horizon_days", "pay_mode", "time_booking"]);
    const cols = have.filter((c) => c in data && !NO.has(c));
    await db.prepare(`UPDATE ${v.kind} SET ${cols.map((c) => c + "=?")}, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(...cols.map((c) => data[c] ?? ""), v.ref_id).run();
    if (cur.slug !== data.slug) {
      const from = TIPOS[v.kind] + cur.slug + "/", to = TIPOS[v.kind] + data.slug + "/";
      await db.batch([db.prepare("DELETE FROM redirects WHERE from_path=?").bind(to), db.prepare("INSERT OR REPLACE INTO redirects (from_path, to_path) VALUES (?, ?)").bind(from, to)]);
      if (v.kind === "packages") await renombrarEnPaquetes(db, cur.slug, data.slug);
    }
  }
  return { ok: true, id: v.ref_id, kind: v.kind, title: data.title, slug: data.slug, url: TIPOS[v.kind] + data.slug + "/", borrador: !cur };
}
