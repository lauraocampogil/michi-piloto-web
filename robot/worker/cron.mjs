// Robot de Michi Piloto en Coolify: revisa Notion cada CHECK_EVERY_MINUTES (10 por defecto).
import { runOnce } from "./run.mjs";
const cada = Number(process.env.CHECK_EVERY_MINUTES || 10) * 60 * 1000;
let ocupado = false;
async function tick() {
  if (ocupado) return;
  ocupado = true;
  try { await runOnce(); } catch (e) { console.error("[robot]", e.message); } finally { ocupado = false; }
}
console.log(`[robot] Michi Piloto en marcha: reviso Notion cada ${cada / 60000} min`);
tick();
setInterval(tick, cada);
