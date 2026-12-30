// わが家のこよみ：合言葉・パパのパスワードを忘れたときの決め直し。
// 使えるのは、データベースに登録された1回だけのリンク（60分で無効）を持つ人だけ。登録がなければ何もできない。
const ORIGIN = 'https://ec0194ii-ops.github.io';
const BASE = Deno.env.get('SUPABASE_URL')!, ADMIN = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer), x => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function derive(password: string, salt: string, iterations: number) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unhex(salt), iterations, hash: 'SHA-256' }, key, 256));
}
async function db(table: string, method: string, query: string, data?: unknown) {
  const r = await fetch(`${BASE}/rest/v1/${table}?${query}`, { method, headers: { apikey: ADMIN, Authorization: `Bearer ${ADMIN}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: data === undefined ? undefined : JSON.stringify(data) });
  if (!r.ok) throw new Error('storage'); return await r.json();
}
const reply = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST' } });
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return reply({});
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);
  try {
    const b = await req.json().catch(() => null);
    if (!b || typeof b.token !== 'string' || !/^[0-9a-f]{64}$/.test(b.token)) return reply({ error: 'link' }, 401);
    const q = `key=eq.${encodeURIComponent('pwreset|' + await sha(b.token))}&sent_at=gt.${encodeURIComponent(new Date(Date.now() - 3600000).toISOString())}`;
    if (!(await db('koyomi_sent', 'GET', q)).length) return reply({ error: 'link' }, 401);
    const fam = typeof b.family === 'string' ? b.family : '', papa = typeof b.papa === 'string' ? b.papa : '';
    if (!fam && !papa) return reply({ error: 'empty' }, 400);
    for (const p of [fam, papa]) if (p && (p.normalize('NFKC').trim().length < 6 || p.length > 256)) return reply({ error: 'short' }, 400);
    const [cfg] = await db('koyomi_config', 'GET', 'id=eq.true');
    const it = cfg.password_iterations || 210000, own = cfg.member_pw?.papa;
    if (fam && papa && fam.normalize('NFKC') === papa.normalize('NFKC')) return reply({ error: 'same' }, 400);
    if (papa && !fam && await derive(papa, cfg.password_salt, it) === cfg.password_hash) return reply({ error: 'same' }, 400);
    if (fam && !papa && own?.hash && await derive(fam, own.salt, own.iterations) === own.hash) return reply({ error: 'same' }, 400);
    const patch: Record<string, unknown> = {}; const salt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
    if (fam) { const s = salt(); patch.password_salt = s; patch.password_iterations = it; patch.password_hash = await derive(fam, s, it); }
    if (papa) { const s = salt(); patch.member_pw = { ...(cfg.member_pw || {}), papa: { hash: await derive(papa, s, it), salt: s, iterations: it, at: new Date().toISOString() } }; }
    if (!(await db('koyomi_sent', 'DELETE', q)).length) return reply({ error: 'link' }, 401);   // one use only
    await db('koyomi_config', 'PATCH', 'id=eq.true', patch);
    return reply({ ok: true, family: !!fam, papa: !!papa });
  } catch { return reply({ error: 'server' }, 500); }
});
