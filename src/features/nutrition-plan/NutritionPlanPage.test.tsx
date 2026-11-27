import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { PDM6_PLAN_ID } from '@/data/seeds';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { NutritionPlanPage } from './NutritionPlanPage';

let storage: AppStorage;
beforeEach(async () => {
  storage = await createTestStorage();
});

const renderPage = () =>
  renderRoutes([{ path: '/programme', element: <NutritionPlanPage /> }], '/programme', storage);

const slotSection = (name: string) => screen.getByRole('region', { name });
const savedPlan = async () => {
  const plan = await storage.nutritionPlans.getById(PDM6_PLAN_ID);
  if (!plan) throw new Error('Programme absent');
  return plan;
};

describe('Programme alimentaire', () => {
  it('affiche le programme PDM6 dès le premier lancement', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Programme PDM6' })).toBeInTheDocument();

    for (const name of [
      'Petit-déjeuner',
      'Déjeuner',
      'Collation',
      'Dîner',
      'Collation supplémentaire',
    ]) {
      expect(slotSection(name)).toBeInTheDocument();
    }
    const lunch = slotSection('Déjeuner');
    expect(within(lunch).getByText('Recette au choix')).toBeInTheDocument();
    expect(within(lunch).getByText('environ 150 g cru')).toBeInTheDocument();
    expect(within(lunch).getByText('100 g minimum')).toBeInTheDocument();
    expect(within(lunch).getByText('3 portions')).toBeInTheDocument();
    expect(within(slotSection('Collation')).getByText('selon préparation')).toBeInTheDocument();
  });

  it('modifie une quantité de référence et l’enregistre localement', async () => {
    renderPage();
    const lunch = await screen.findByRole('region', { name: 'Déjeuner' });
    await userEvent.click(within(lunch).getByRole('button', { name: /Viande, poisson ou œufs/ }));

    const quantity = screen.getByRole('textbox', { name: 'Quantité' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '180');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Aliment modifié')).toBeInTheDocument();
    expect(within(slotSection('Déjeuner')).getByText('environ 180 g cru')).toBeInTheDocument();
    // Le dîner n'est pas modifié.
    expect(within(slotSection('Dîner')).getByText('environ 150 g cru')).toBeInTheDocument();

    const plan = await savedPlan();
    const lunchSlot = plan.slots.find((s) => s.name === 'Déjeuner');
    expect(lunchSlot?.components[0]?.spec?.quantity).toEqual({
      amount: 180,
      unit: 'g',
      state: 'raw',
    });
  });

  it('refuse une quantité invalide sans enregistrer', async () => {
    renderPage();
    const snack = await screen.findByRole('region', { name: 'Collation' });
    await userEvent.click(within(snack).getByRole('button', { name: /Crème de riz/ }));

    const quantity = screen.getByRole('textbox', { name: 'Quantité' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, 'beaucoup');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(quantity).toHaveAccessibleDescription(/quantité positive/);
    const plan = await savedPlan();
    const snackSlot = plan.slots.find((s) => s.name === 'Collation');
    expect(snackSlot?.components[0]?.spec?.quantity.amount).toBe(50);
  });

  it('ajoute un repas, modifie son horaire puis le supprime', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter un repas' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nom du repas' }),
      'Collation du matin',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('region', { name: 'Collation du matin' })).toBeInTheDocument();
    expect((await savedPlan()).slots).toHaveLength(6);

    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier le repas Collation du matin' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer ce repas' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }));

    expect(await screen.findByText('Repas supprimé')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Collation du matin' })).not.toBeInTheDocument();
    expect((await savedPlan()).slots).toHaveLength(5);
  });

  it('modifie la règle des matières grasses', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Programme PDM6' });
    expect(screen.getByText(/Huile d'olive \(10 g par portion\)/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Modifier' }));
    const portions = screen.getByRole('textbox', { name: 'Portions par repas' });
    await userEvent.clear(portions);
    await userEvent.type(portions, '2');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Dîner' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Règle des matières grasses enregistrée')).toBeInTheDocument();
    const rule = (await savedPlan()).fatPortionsRule;
    expect(rule.portionsPerMeal).toBe(2);
    expect(rule.appliesToSlotIds).toEqual(['seed:meal-slot:lunch']);
    expect(within(slotSection('Dîner')).queryByText('Matières grasses')).not.toBeInTheDocument();
  });

  it('rattache un nouvel aliment à un ingrédient de la bibliothèque', async () => {
    renderPage();
    const lunch = await screen.findByRole('region', { name: 'Déjeuner' });
    await userEvent.click(within(lunch).getByRole('button', { name: 'Ajouter un aliment' }));

    await userEvent.type(screen.getByRole('textbox', { name: 'Libellé' }), 'Citron');
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Rattacher à' }),
      'Un ingrédient de la bibliothèque',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByRole('combobox', { name: 'Ingrédient' })).toHaveAccessibleDescription(
      'Faites un choix.',
    );

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Ingrédient' }),
      'Citron jaune',
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Quantité' }), '1');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Unité' }), 'Unités');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Aliment ajouté')).toBeInTheDocument();
    const lunchSlot = (await savedPlan()).slots.find((s) => s.name === 'Déjeuner');
    expect(lunchSlot?.components.at(-1)).toMatchObject({
      label: 'Citron',
      target: { type: 'ingredient', ingredientId: 'seed:ingredient:lemon' },
      spec: { quantity: { amount: 1, unit: 'unit' } },
    });
  });
});
