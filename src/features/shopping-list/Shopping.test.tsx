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

describe('Courses › À acheter', () => {
  it('calcule la liste depuis les repas fixes puis depuis le planning complété', async () => {
    renderAt('/courses/achats');
    expect(await screen.findByText('Courses du dim. 29 nov. au sam. 5 déc.')).toBeInTheDocument();
    expect(screen.getByText('0 repas avec recette · 21 repas fixes')).toBeInTheDocument();
    expect(lineOf('Gainer')).toHaveTextContent('700 g');
    expect(lineOf('Fruits')).toHaveTextContent('14 portions');

    await userEvent.click(screen.getByRole('button', { name: 'Compléter le planning' }));
    expect(await screen.findByText('12 repas avec recette · 21 repas fixes')).toBeInTheDocument();
    expect(lineOf('Blanc de poulet')).toHaveTextContent('900 g');
    expect(lineOf('Fruits')).toHaveTextContent('26 portions');
    expect(lineOf('Pommes de terre')).toHaveTextContent('Poids cru estimé, pour 900 g cuit1,1 kg');

    const meat = screen.getByRole('region', { name: 'Viandes et poissons' });
    expect(meat).toHaveTextContent('0/4');
    expect(within(meat).getAllByRole('button', { pressed: false })).toHaveLength(4);
  });

  it('coche, masque, modifie une quantité et ajoute un produit — état conservé au rechargement', async () => {
    renderAt('/courses/achats');
    await userEvent.click(await screen.findByRole('button', { name: 'Compléter le planning' }));
    await screen.findByText('12 repas avec recette · 21 repas fixes');

    // Cocher
    await userEvent.click(lineOf('Blanc de poulet'));
    expect(lineOf('Blanc de poulet')).toHaveAttribute('aria-pressed', 'true');
    const progress = screen.getByRole('progressbar', { name: 'Avancement des courses' });
    expect(progress).toHaveAttribute('aria-valuenow', '1');

    // Masquer les produits pris
    await userEvent.click(screen.getByRole('checkbox', { name: 'Masquer les produits pris' }));
    expect(screen.queryByRole('button', { name: /^Blanc de poulet/ })).not.toBeInTheDocument();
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
    expect(lineOf('Blanc de poulet')).toHaveAttribute('aria-pressed', 'true');
    expect(lineOf('Saumon')).toHaveTextContent('400 g');

    const [list] = await storage.shoppingLists.getAll();
    expect(list?.id).toBe('2026-11-29~2026-12-05');
    expect(list?.generated[`${seedId('ingredient', 'chicken-breast')}|g|raw`]?.checked).toBe(true);
    expect(list?.manualItems.map((i) => i.label)).toEqual(['Éponges']);
  });

  it('recalcule quand le planning change, en conservant les ajouts manuels', async () => {
    renderAt('/courses/achats');
    await userEvent.click(await screen.findByRole('button', { name: 'Compléter le planning' }));
    await screen.findByText('12 repas avec recette · 21 repas fixes');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un produit' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Produit' }), 'Café');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    // Le saumon est retiré du planning (ailleurs dans l'application).
    const meals = await storage.plannedMeals.getAll();
    for (const meal of meals.filter((m) => m.recipeNameSnapshot?.startsWith('Saumon'))) {
      await storage.plannedMeals.delete(meal.id);
    }
    cleanup();
    renderAt('/courses/achats');
    expect(await screen.findByText('10 repas avec recette · 21 repas fixes')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Saumon/ })).not.toBeInTheDocument();
    expect(lineOf('Riz basmati')).toHaveTextContent('300 g');
    expect(lineOf('Café')).toBeInTheDocument();
  });

  it('change de période', async () => {
    renderAt('/courses/achats');
    await userEvent.click(await screen.findByRole('button', { name: 'Période' }));
    await userEvent.click(screen.getByRole('button', { name: "7 jours dès aujourd'hui" }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Courses du sam. 28 nov. au ven. 4 déc.')).toBeInTheDocument();
    expect(await storage.meta.get('shoppingPeriod')).toEqual({
      start: '2026-11-28',
      end: '2026-12-04',
    });
  });
});
