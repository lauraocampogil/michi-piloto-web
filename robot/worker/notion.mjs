// Notion: lee las fichas «Listo para producir» / «Aprobado» y guarda el resultado.
const API = "https://api.notion.com/v1";
const H = () => ({ Authorization: `Bearer ${process.env.NOTION_TOKEN}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" });

async function pedir(ruta, opciones = {}) {
  const r = await fetch(API + ruta, { ...opciones, headers: H() });
  const j = await r.json();
  if (!r.ok) throw new Error(`Notion ${r.status}: ${j.message || JSON.stringify(j)}`);
  return j;
}

const texto = (p) => (p?.rich_text || p?.title || []).map((t) => t.plain_text).join("");

export async function fichasPendientes() {
  const db = process.env.NOTION_DB;
  const j = await pedir(`/databases/${db}/query`, {
    method: "POST",
    body: JSON.stringify({
      filter: { or: [{ property: "Estado", status: { equals: "Listo para producir" } }, { property: "Estado", status: { equals: "Aprobado" } }] },
      sorts: [{ property: "Fecha", direction: "ascending" }],
      page_size: 20,
    }),
  });
  return j.results.map((p) => {
    const pr = p.properties;
    return {
      id: p.id,
      titulo: texto(pr["Vuelo"]),
      estado: pr["Estado"]?.status?.name,
      formato: pr["Formato"]?.select?.name || "Short",
      serie: pr["Serie"]?.select?.name || "Vuelo",
      fecha: pr["Fecha"]?.date?.start,
      tituloYT: texto(pr["Título YouTube"]),
      descYT: texto(pr["Descripción YouTube"]),
      tiktok: texto(pr["Caption TikTok"]),
      instagram: texto(pr["Caption Instagram"]),
      hashtags: texto(pr["Hashtags"]),
      video: pr["Vídeo"]?.url || "",
      musica: texto(pr["Música"]),
    };
  });
}

/** El guion es el primer bloque de código (JSON) de la página. */
export async function guionDe(pageId) {
  let cursor;
  do {
    const j = await pedir(`/blocks/${pageId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    for (const b of j.results) {
      if (b.type === "code") return JSON.parse(b.code.rich_text.map((t) => t.plain_text).join(""));
    }
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  throw new Error("La ficha no tiene el guion (bloque de código JSON)");
}

export async function actualizar(pageId, cambios) {
  const properties = {};
  if (cambios.estado) properties["Estado"] = { status: { name: cambios.estado } };
  if (cambios.error !== undefined) properties["Error"] = { rich_text: [{ text: { content: String(cambios.error).slice(0, 1900) } }] };
  if (cambios.video !== undefined) properties["Vídeo"] = { url: cambios.video || null };
  if (cambios.musica !== undefined) properties["Música"] = { rich_text: [{ text: { content: cambios.musica } }] };
  await pedir(`/pages/${pageId}`, { method: "PATCH", body: JSON.stringify({ properties }) });
}
