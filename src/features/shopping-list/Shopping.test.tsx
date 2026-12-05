import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '@/app/routes';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { seedId } from '@/utils/id';

let storage: AppStorage;
beforeEach(async () => {
  // Samedi 28 novembre 2026 : période par défaut du dimanche 29 au samedi 5 décembre.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 28, 10));
  storage = await createTestStorage();
});
afterEach(() => {
  vi.useRealTimers();
});

const renderAt = (path: string) => renderRoutes(routes, path, storage);
const lineOf = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });

describe('Planning › Semaine', () => {
  it("ne propose aucune rotation tant que le carnet n'en définit pas", async () => {
    renderAt('/planning/semaine');
    await screen.findByRole('button', { name: 'Semaine précédente' });
    expect(screen.queryByRole('button', { name: /rotation du carnet/ })).not.toBeInTheDocument();
  });

  it('choisit une recette pour un repas puis le libère', async () => {
    renderAt('/planning/semaine');
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : aucune recette',
      }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Cabillaud, pommes de terre rôties et sauce citron' }),
    );
    expect(
      await screen.findByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : Cabillaud, pommes de terre rôties et sauce citron',
      }),
    ).toBeInTheDocument();

    const [meal] = await storage.plannedMeals.getAll();
    expect(meal).toMatchObject({
      date: '2026-11-29',
      recipeNameSnapshot: 'Cabillaud, pommes de terre rôties et sauce citron',
    });
    expect(
      meal?.items.find((i) => i.ingredientNameSnapshot === 'Cabillaud')?.quantity?.amount,
    ).toBe(180);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : Cabillaud, pommes de terre rôties et sauce citron',
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Laisser ce repas libre' }));
    expect(await screen.findByText('Repas retiré du planning')).toBeInTheDocument();
    expect(await storage.plannedMeals.getAll()).toHaveLength(0);
  });
});

async function choose(name: string, portions: number) {
  const recipe = (await storage.recipes.getAll()).find((r) => r.name === name);
  if (!recipe) throw new Error(`Recette introuvable : ${name}`);
  const current = (await storage.meta.get<unknown[]>('shoppingSelection')) ?? [];
  await storage.meta.set('shoppingSelection', [...current, { recipeId: recipe.id, portions }]);
}

describe('Courses › À acheter', () => {
  it("n'affiche rien tant qu'aucune recette n'est choisie, même si le planning est rempli", async () => {
    renderAt('/planning/semaine');
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : aucune recette',
      }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Cabillaud, pommes de terre rôties et sauce citron' }),
    );
    await screen.findByRole('button', {
      name: 'Déjeuner du dimanche 29 novembre : Cabillaud, pommes de terre rôties et sauce citron',
    });
    expect(await storage.plannedMeals.getAll()).toHaveLength(1);
    cleanup();

    renderAt('/courses/achats');
    expect(await screen.findByText('Rien à acheter')).toBeInTheDocument();
    expect(screen.getByText('0 recette choisie')).toBeInTheDocument();
  });

  it('calcule la liste depuis les recettes choisies et leurs portions', async () => {
    await choose('Cabillaud, pommes de terre rôties et sauce citron', 2);
    renderAt('/courses/achats');
    expect(await screen.findByText('1 recette choisie')).toBeInTheDocument();
    expect(lineOf('Cabillaud')).toHaveTextContent('360 g');

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Une portion de plus : Cabillaud, pommes de terre rôties et sauce citron',
      }),
    );
    expect(lineOf('Cabillaud')).toHaveTextContent('540 g');
    expect(await storage.meta.get('shoppingSelection')).toMatchObject([{ portions: 3 }]);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Retirer Cabillaud, pommes de terre rôties et sauce citron',
      }),
    );
    expect(await screen.findByText('Rien à acheter')).toBeInTheDocument();
  });

  it("s'alimente depuis l'écran Recettes", async () => {
    renderAt('/recettes');
    const [first] = await screen.findAllByRole('button', { name: 'Ajouter aux courses' });
    await userEvent.click(first as HTMLElement);
    expect(await screen.findByRole('button', { name: 'Dans mes courses' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    cleanup();

    renderAt('/courses/achats');
    expect(await screen.findByText('1 recette choisie')).toBeInTheDocument();
    expect(screen.queryByText('Rien à acheter')).not.toBeInTheDocument();
  });

  it('coche, masque, modifie une quantité et ajoute un produit — état conservé au rechargement', async () => {
    await choose('Cabillaud, pommes de terre rôties et sauce citron', 2);
    await choose('Poulet à la crème et aux champignons', 2);
    renderAt('/courses/achats');
    await screen.findByText('2 recettes choisies');

    // Cocher
    await userEvent.click(lineOf('Cabillaud'));
    expect(lineOf('Cabillaud')).toHaveAttribute('aria-pressed', 'true');
    const progress = screen.getByRole('progressbar', { name: 'Avancement des courses' });
    expect(progress).toHaveAttribute('aria-valuenow', '1');

    // Masquer les produits pris
    await userEvent.click(screen.getByRole('checkbox', { name: 'Masquer les produits pris' }));
    expect(screen.queryByRole('button', { name: /^Cabillaud/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Masquer les produits pris' }));

    // Modifier une quantité
    await userEvent.click(screen.getByRole('button', { name: 'Modifier Cabillaud' }));
    const quantity = screen.getByRole('textbox', { name: 'Quantité à acheter' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '400');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(lineOf('Cabillaud')).toHaveTextContent('Quantité modifiée400 g');

    // Ajouter un produit
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un produit' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Produit' }), 'Éponges');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(lineOf('Éponges')).toBeInTheDocument();

    // Rechargement : tout est conservé.
    cleanup();
    renderAt('/courses/achats');
    expect(await screen.findByRole('button', { name: /^Éponges/ })).toBeInTheDocument();
    expect(lineOf('Cabillaud')).toHaveAttribute('aria-pressed', 'true');
    expect(lineOf('Cabillaud')).toHaveTextContent('400 g');

    const [list] = await storage.shoppingLists.getAll();
    expect(list?.generated[`${seedId('ingredient', 'cod')}|g|raw`]?.checked).toBe(true);
    expect(list?.manualItems.map((i) => i.label)).toEqual(['Éponges']);
  });
});
