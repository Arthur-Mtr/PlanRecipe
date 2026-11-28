import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { routes } from './routes';

let storage: AppStorage;
beforeAll(async () => {
  storage = await createTestStorage();
});

const renderAt = (path: string) => renderRoutes(routes, path, storage);

const mobileNav = () => screen.getByRole('navigation', { name: 'Navigation principale (mobile)' });

describe('Navigation', () => {
  it("ouvre par défaut le Planning, vue Aujourd'hui", () => {
    const router = renderAt('/');
    expect(router.state.location.pathname).toBe('/planning/aujourdhui');
    expect(screen.getByRole('heading', { level: 1, name: 'Planning' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: "Aujourd'hui" })).toBeInTheDocument();
  });

  it('propose exactement trois onglets principaux, sans menu « Plus »', () => {
    renderAt('/');
    const links = within(mobileNav()).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual(['Planning', 'Recettes', 'Courses']);
    expect(screen.queryByText('Plus')).not.toBeInTheDocument();
  });

  it.each([
    ['/planning/aujourdhui', 'Planning', "Aujourd'hui"],
    ['/planning/semaine', 'Planning', 'Semaine'],
    ['/courses/achats', 'Courses', 'À acheter'],
    ['/courses/inventaire', 'Courses', 'À la maison'],
  ])('affiche la vue %s', async (path, space, view) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: space })).toBeInTheDocument();
    // Vues développées : un élément caractéristique, chargé depuis le stockage.
    const developedViews: Record<string, () => Promise<HTMLElement>> = {
      Semaine: () => screen.findByRole('button', { name: 'Semaine précédente' }),
      'À acheter': () => screen.findByRole('button', { name: 'Ajouter un produit' }),
    };
    const developed = developedViews[view];
    if (developed) {
      expect(await developed()).toBeInTheDocument();
    } else {
      expect(screen.getByRole('heading', { level: 2, name: view })).toBeInTheDocument();
    }
    // L'onglet principal et le segment correspondants sont marqués actifs.
    expect(within(mobileNav()).getByRole('link', { name: space })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: view })).toHaveAttribute('aria-current', 'page');
  });

  it('affiche la vue Recettes, sans onglet Ingrédients', async () => {
    renderAt('/recettes');
    expect(screen.getByRole('heading', { level: 1, name: 'Recettes' })).toBeInTheDocument();
    expect(
      await screen.findByRole('searchbox', { name: 'Rechercher une recette' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ingrédients' })).not.toBeInTheDocument();
    expect(within(mobileNav()).getByRole('link', { name: 'Recettes' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it.each([
    ['/planning', '/planning/aujourdhui'],
    ['/bibliotheque', '/recettes'],
    ['/bibliotheque/recettes', '/recettes'],
    ['/courses', '/courses/achats'],
  ])('redirige %s vers sa vue par défaut', (path, expected) => {
    expect(renderAt(path).state.location.pathname).toBe(expected);
  });

  it.each([
    ['/ingredients', '/recettes'],
    ['/bibliotheque/ingredients', '/recettes'],
    ['/inventaire', '/courses/inventaire'],
    ['/plus', '/planning/aujourdhui'],
  ])("redirige l'ancienne URL %s", (path, expected) => {
    expect(renderAt(path).state.location.pathname).toBe(expected);
  });

  it('donne accès au programme alimentaire depuis le header', async () => {
    const router = renderAt('/');
    await userEvent.click(
      screen.getByRole('link', { name: 'Espace personnel : programme alimentaire' }),
    );
    expect(router.state.location.pathname).toBe('/programme');
    expect(screen.getByRole('heading', { level: 1, name: 'Mon programme' })).toBeInTheDocument();
  });

  it('change de vue interne et revient en arrière avec l’historique', async () => {
    const router = renderAt('/');
    await userEvent.click(within(mobileNav()).getByRole('link', { name: 'Courses' }));
    expect(router.state.location.pathname).toBe('/courses/achats');

    await userEvent.click(screen.getByRole('link', { name: 'À la maison' }));
    expect(router.state.location.pathname).toBe('/courses/inventaire');

    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe('/courses/achats');
    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe('/planning/aujourdhui');
  });

  it('affiche une page introuvable pour une route inconnue', () => {
    renderAt('/inexistant');
    expect(screen.getByRole('heading', { name: 'Page introuvable' })).toBeInTheDocument();
  });
});
