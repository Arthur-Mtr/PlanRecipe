// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { COOKIE_NAME, handleAccess, LOGIN_PATH } from './access-gate';

const BASE = 'https://planrecipe.example';
const options = { password: 'secret-de-test', failureDelayMs: 0 };

const page = (path: string, headers: Record<string, string> = {}) =>
  new Request(`${BASE}${path}`, { headers: { accept: 'text/html', ...headers } });

const login = (password: string) =>
  new Request(`${BASE}${LOGIN_PATH}`, {
    method: 'POST',
    body: new URLSearchParams({ password }),
  });

async function loginCookie(): Promise<string> {
  const response = await handleAccess(login(options.password), options);
  const setCookie = response?.headers.get('set-cookie') ?? '';
  return setCookie.split(';')[0] ?? '';
}

describe("Protection d'accès", () => {
  it('redirige une page vers la connexion sans cookie', async () => {
    const response = await handleAccess(page('/planning/aujourdhui'), options);
    expect(response?.status).toBe(302);
    expect(response?.headers.get('location')).toBe(LOGIN_PATH);
  });

  it('refuse un fichier (script, manifeste) sans cookie', async () => {
    const response = await handleAccess(new Request(`${BASE}/assets/index.js`), options);
    expect(response?.status).toBe(401);
  });

  it('affiche la page de connexion', async () => {
    const response = await handleAccess(page(LOGIN_PATH), options);
    expect(response?.status).toBe(200);
    expect(await response?.text()).toContain('Mot de passe');
  });

  it('refuse un mauvais mot de passe', async () => {
    const response = await handleAccess(login('mauvais'), options);
    expect(response?.status).toBe(401);
    expect(response?.headers.get('set-cookie')).toBeNull();
    expect(await response?.text()).toContain('Mot de passe incorrect');
  });

  it('pose un cookie sécurisé puis laisse passer les requêtes', async () => {
    const response = await handleAccess(login(options.password), options);
    expect(response?.status).toBe(303);
    const setCookie = response?.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${COOKIE_NAME}=`);
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/Secure/);
    expect(setCookie).not.toContain(options.password);

    const cookie = await loginCookie();
    expect(await handleAccess(page('/', { cookie }), options)).toBeUndefined();
  });

  it('invalide les cookies quand le mot de passe change', async () => {
    const cookie = await loginCookie();
    const response = await handleAccess(page('/', { cookie }), {
      ...options,
      password: 'nouveau-mot-de-passe',
    });
    expect(response?.status).toBe(302);
  });

  it("refuse tout accès si le mot de passe n'est pas configuré", async () => {
    const response = await handleAccess(page('/'), { password: undefined });
    expect(response?.status).toBe(503);
  });
});
