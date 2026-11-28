import { cleanup, screen, within } from '@testing-library/react';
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
  it('complète la semaine avec la rotation du carnet', async () => {
    renderAt('/planning/semaine');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Compléter avec la rotation du carnet (12)' }),
    );
    expect(
      await screen.findByText('12 repas planifiés avec la rotation du carnet'),
    ).toBeInTheDocument();

    const monday = screen.getByRole('listitem', { name: 'lundi 23 novembre' });
    expect(within(monday).getByText('Poulet à la crème et aux champignons')).toBeInTheDocument();
    expect(within(monday).getByText('Pâtes à la bolognaise')).toBeInTheDocument();
    expect(await storage.plannedMeals.getAll()).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Rotation du carnet appliquée' })).toBeDisabled();
  });

  it('choisit une recette pour un repas puis le libère', async () => {
    renderAt('/planning/semaine');
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : aucune recette',
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Saumon teriyaki, riz et brocolis' }));
    expect(
      await screen.findByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : Saumon teriyaki, riz et brocolis',
      }),
    ).toBeInTheDocument();

    const [meal] = await storage.plannedMeals.getAll();
    expect(meal).toMatchObject({
      date: '2026-11-29',
      recipeNameSnapshot: 'Saumon teriyaki, riz et brocolis',
    });
    expect(meal?.items.find((i) => i.ingredientNameSnapshot === 'Saumon')?.quantity?.amount).toBe(
      180,
    );

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Déjeuner du dimanche 29 novembre : Saumon teriyaki, riz et brocolis',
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
      await screen.findByRole('button', { name: 'Compléter avec la rotation du carnet (12)' }),
    );
    await screen.findByText('12 repas planifiés avec la rotation du carnet');
    cleanup();

    renderAt('/courses/achats');
    expect(await screen.findByText('Rien à acheter')).toBeInTheDocument();
    expect(screen.getByText('0 recette choisie')).toBeInTheDocument();
  });

  it('calcule la liste depuis les recettes choisies et leurs portions', async () => {
    await choose('Saumon teriyaki, riz et brocolis', 2);
    renderAt('/courses/achats');
    expect(await screen.findByText('1 recette choisie')).toBeInTheDocument();
    expect(lineOf('Saumon')).toHaveTextContent('360 g');

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Une portion de plus : Saumon teriyaki, riz et brocolis',
      }),
    );
    expect(lineOf('Saumon')).toHaveTextContent('540 g');
    expect(await storage.meta.get('shoppingSelection')).toMatchObject([{ portions: 3 }]);

    await userEvent.click(
      screen.getByRole('button', { name: 'Retirer Saumon teriyaki, riz et brocolis' }),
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
    await choose('Saumon teriyaki, riz et brocolis', 2);
    await choose('Poulet à la crème et aux champignons', 2);
    renderAt('/courses/achats');
    await screen.findByText('2 recettes choisies');

    // Cocher
    await userEvent.click(lineOf('Saumon'));
    expect(lineOf('Saumon')).toHaveAttribute('aria-pressed', 'true');
    const progress = screen.getByRole('progressbar', { name: 'Avancement des courses' });
    expect(progress).toHaveAttribute('aria-valuenow', '1');

    // Masquer les produits pris
    await userEvent.click(screen.getByRole('checkbox', { name: 'Masquer les produits pris' }));
    expect(screen.queryByRole('button', { name: /^Saumon/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Masquer les produits pris' }));

    // Modifier une quantité
    await userEvent.click(screen.getByRole('button', { name: 'Modifier Saumon' }));
    const quantity = screen.getByRole('textbox', { name: 'Quantité à acheter' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '400');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(lineOf('Saumon')).toHaveTextContent('Quantité modifiée400 g');

    // Ajouter un produit
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un produit' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Produit' }), 'Éponges');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(lineOf('Éponges')).toBeInTheDocument();

    // Rechargement : tout est conservé.
    cleanup();
    renderAt('/courses/achats');
    expect(await screen.findByRole('button', { name: /^Éponges/ })).toBeInTheDocument();
    expect(lineOf('Saumon')).toHaveAttribute('aria-pressed', 'true');
    expect(lineOf('Saumon')).toHaveTextContent('400 g');

    const [list] = await storage.shoppingLists.getAll();
    expect(list?.generated[`${seedId('ingredient', 'salmon')}|g|raw`]?.checked).toBe(true);
    expect(list?.manualItems.map((i) => i.label)).toEqual(['Éponges']);
  });
});
