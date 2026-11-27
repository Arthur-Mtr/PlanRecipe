import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/routes';
import { INGREDIENT_IDS } from '@/data/seeds';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { seedId } from '@/utils/id';

let storage: AppStorage;
beforeEach(async () => {
  storage = await createTestStorage();
});

const renderAt = (path: string) => renderRoutes(routes, path, storage);
const detailPath = (key: string) =>
  `/bibliotheque/ingredients/${encodeURIComponent(seedId('ingredient', key))}`;

describe('Bibliothèque › Ingrédients', () => {
  it('liste les ingrédients habituels et ceux du programme', async () => {
    renderAt('/bibliotheque/ingredients');
    const list = await screen.findByRole('list', { name: 'Ingrédients' });
    expect(within(list).getByText('Blanc de poulet')).toBeInTheDocument();
    expect(within(list).getByText('Gainer (poudre)')).toBeInTheDocument();
    expect(within(list).getByText('Sauce soja réduite en sel')).toBeInTheDocument();
  });

  it('recherche sans tenir compte des accents et filtre par catégorie', async () => {
    renderAt('/bibliotheque/ingredients');
    const search = await screen.findByRole('searchbox', { name: 'Rechercher un ingrédient' });
    await userEvent.type(search, 'creme');
    const list = screen.getByRole('list', { name: 'Ingrédients' });
    expect(
      within(list)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual([
      expect.stringContaining('Crème de riz'),
      expect.stringContaining('Crème fraîche à 15 % MG'),
    ]);

    await userEvent.clear(search);
    await userEvent.click(screen.getByRole('button', { name: 'Poissons et fruits de mer' }));
    expect(
      within(screen.getByRole('list', { name: 'Ingrédients' }))
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual([expect.stringContaining('Cabillaud'), expect.stringContaining('Saumon')]);
  });

  it('ajoute un ingrédient et refuse un doublon', async () => {
    renderAt('/bibliotheque/ingredients');
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter' }));

    const name = screen.getByRole('textbox', { name: 'Nom' });
    await userEvent.type(name, 'saumon');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(name).toHaveAccessibleDescription('Un ingrédient porte déjà ce nom.');

    await userEvent.clear(name);
    await userEvent.type(name, 'Quinoa');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Catégorie' }), 'Féculents');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Ingrédient ajouté')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Ingrédients' })).getByText('Quinoa'),
    ).toBeInTheDocument();
    const saved = (await storage.ingredients.getAll()).find((i) => i.name === 'Quinoa');
    expect(saved).toMatchObject({ category: 'starches', allowedUnits: ['g'], defaultUnit: 'g' });
  });
});

describe('Fiche ingrédient et équivalences', () => {
  it('affiche les caractéristiques et convertit avec les équivalences du carnet', async () => {
    renderAt(detailPath('chicken-breast'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Blanc de poulet' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Viandes et poissons')).toBeInTheDocument();

    const card = screen.getByRole('region', { name: 'Protides' });
    const quantity = within(card).getByRole('textbox', { name: 'Quantité de Blanc de poulet' });
    expect(quantity).toHaveValue('100');

    await userEvent.clear(quantity);
    await userEvent.type(quantity, '150');
    const equivalents = within(card).getByRole('list', { name: 'Équivalents de Blanc de poulet' });
    const fish = within(equivalents).getByText('Poisson frais').closest('li');
    expect(fish).toHaveTextContent('≈ 180 g cru');
    const eggs = within(equivalents).getByText('Œufs').closest('li');
    expect(eggs).toHaveTextContent('≈ 3 unités');
  });

  it("signale l'absence d'extrapolation hors du carnet", async () => {
    renderAt(detailPath('basmati-rice'));
    const card = await screen.findByRole('region', { name: 'Glucides' });
    const quantity = within(card).getByRole('textbox', { name: 'Quantité de Riz basmati' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '150');

    const equivalents = within(card).getByRole('list', { name: 'Équivalents de Riz basmati' });
    expect(within(equivalents).getByText('Féculents cuits').closest('li')).toHaveTextContent(
      '≈ 450 g cuit',
    );
    expect(within(equivalents).getByText('Légumineuses cuites').closest('li')).toHaveTextContent(
      'Hors des valeurs du carnet',
    );
  });

  it('empêche de supprimer un ingrédient utilisé par le programme', async () => {
    renderAt(`/bibliotheque/ingredients/${encodeURIComponent(INGREDIENT_IDS.gainer)}`);
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier' }));
    expect(
      await screen.findByText('Suppression impossible : ingrédient utilisé par'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Programme PDM6 — Petit-déjeuner : Shaker de gainer'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Supprimer cet ingrédient' }),
    ).not.toBeInTheDocument();
  });

  it('supprime un ingrédient inutilisé puis revient à la liste', async () => {
    const router = renderAt(detailPath('unsweetened-plant-milk'));
    await userEvent.click(await screen.findByRole('button', { name: 'Modifier' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer cet ingrédient' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }));

    expect(await screen.findByText('Ingrédient supprimé')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/bibliotheque/ingredients');
    expect(
      await storage.ingredients.getById(seedId('ingredient', 'unsweetened-plant-milk')),
    ).toBeUndefined();
  });

  it('rattache un ingrédient à une équivalence du carnet', async () => {
    renderAt(detailPath('lime'));
    expect(await screen.findByText(/n'est rattaché à aucune ligne du carnet/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Modifier' }));
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Ajouter une équivalence' }),
      'Fruits — Pomme, orange ou poire',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByRole('region', { name: 'Fruits' })).toBeInTheDocument();
    const saved = await storage.ingredients.getById(seedId('ingredient', 'lime'));
    expect(saved?.equivalenceRefs).toHaveLength(1);
  });
});
