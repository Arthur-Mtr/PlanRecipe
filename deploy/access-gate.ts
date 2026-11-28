/**
 * Protection d'accès par mot de passe unique (usage personnel), exécutée par le middleware
 * Vercel avant de servir l'application. Aucune donnée utilisateur ne transite par ici :
 * les données restent dans le navigateur (IndexedDB) ; seul le code de l'app est protégé.
 *
 * - Le mot de passe est fourni par la variable d'environnement `ACCESS_PASSWORD` (Vercel).
 * - Après connexion, un cookie HttpOnly longue durée contient une empreinte SHA-256 du mot
 *   de passe : changer le mot de passe déconnecte tous les appareils.
 * - Sans variable configurée, l'accès est refusé (fermé par défaut).
 */

export const LOGIN_PATH = '/__acces';
export const COOKIE_NAME = 'planrecipe_access';
/** 400 jours : durée maximale acceptée par les navigateurs. */
export const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

export interface GateOptions {
  password: string | undefined;
  /** Pause après un mauvais mot de passe (ralentit les essais en série). */
  failureDelayMs?: number;
}

async function accessToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`planrecipe-access:v1:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Comparaison en temps constant de deux chaînes de même nature. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${String(c.charCodeAt(0))};`);
}

export function loginPage(error?: string): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#2f7d5b">
<title>PlanRecipe — accès</title>
<style>
  :root { color-scheme: light dark; --primary: #2f7d5b; --bg: #f6f7f5; --surface: #fff; --text: #1d2420; --muted: #5b655f; --error: #b3261e; }
  @media (prefers-color-scheme: dark) { :root { --primary: #5fbf91; --bg: #121614; --surface: #1b201d; --text: #e6ebe8; --muted: #a3ada7; --error: #f2b8b5; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 16px; background: var(--bg); color: var(--text); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { width: 100%; max-width: 360px; background: var(--surface); border-radius: 16px; padding: 24px; box-shadow: 0 4px 16px rgb(0 0 0 / 8%); }
  h1 { margin: 0 0 4px; font-size: 1.375rem; }
  p { margin: 0 0 16px; color: var(--muted); }
  label { display: block; font-weight: 600; margin-bottom: 6px; }
  input { width: 100%; min-height: 44px; padding: 10px 12px; font: inherit; border: 1px solid var(--muted); border-radius: 10px; background: transparent; color: inherit; }
  button { width: 100%; min-height: 44px; margin-top: 16px; border: 0; border-radius: 10px; font: inherit; font-weight: 600; background: var(--primary); color: #fff; cursor: pointer; }
  .error { color: var(--error); margin: 8px 0 0; }
</style>
</head>
<body>
<main>
  <h1>PlanRecipe</h1>
  <p>Application personnelle. Saisissez le mot de passe d'accès.</p>
  <form method="post" action="${LOGIN_PATH}">
    <label for="password">Mot de passe</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ''}
    <button type="submit">Entrer</button>
  </form>
</main>
</body>
</html>`;
}

function htmlResponse(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE },
  });
}

/**
 * Décide du sort d'une requête : `undefined` = laisser passer (servir l'application),
 * sinon la réponse à renvoyer (page de connexion, redirection, refus).
 */
export async function handleAccess(
  request: Request,
  { password, failureDelayMs = 1000 }: GateOptions,
): Promise<Response | undefined> {
  if (!password) {
    return new Response('Protection d’accès non configurée (ACCESS_PASSWORD).', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', ...NO_STORE },
    });
  }

  const url = new URL(request.url);
  const expected = await accessToken(password);

  if (url.pathname === LOGIN_PATH) {
    if (request.method !== 'POST') return htmlResponse(loginPage(), 200);

    // Formulaire urlencoded court : lu en texte, taille bornée (pas d'analyse multipart).
    const body = await request.text().catch(() => '');
    const submitted = body.length <= 4096 ? new URLSearchParams(body).get('password') : null;
    if (typeof submitted === 'string' && safeEqual(await accessToken(submitted), expected)) {
      return new Response(null, {
        status: 303,
        headers: {
          location: '/',
          'set-cookie': `${COOKIE_NAME}=${expected}; Max-Age=${String(COOKIE_MAX_AGE)}; Path=/; HttpOnly; Secure; SameSite=Lax`,
          ...NO_STORE,
        },
      });
    }
    if (failureDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, failureDelayMs));
    return htmlResponse(loginPage('Mot de passe incorrect.'), 401);
  }

  const cookie = readCookie(request, COOKIE_NAME);
  if (cookie !== undefined && safeEqual(cookie, expected)) return undefined;

  const wantsPage =
    request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html');
  if (wantsPage) {
    return new Response(null, { status: 302, headers: { location: LOGIN_PATH, ...NO_STORE } });
  }
  return new Response('Accès refusé', {
    status: 401,
    headers: { 'content-type': 'text/plain; charset=utf-8', ...NO_STORE },
  });
}
