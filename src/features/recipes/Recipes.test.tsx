import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { recipePath } from '@/app/navigation';
import { routes } from '@/app/routes';
import { RECIPE_IDS } from '@/data/seeds';
import type { AppStorage } from '@/services/storage';
import { createTestStorage, renderRoutes } from '@/tests/test-utils';
import { seedId } from '@/utils/id';

let storage: AppStorage;
beforeEach(async () => {
  storage = await createTestStorage();
});

const renderAt = (path: string) => renderRoutes(routes, path, storage);
const checkRow = (label: string) =>
  within(screen.getByRole('list', { name: 'Contrôles du programme' }))
    .getByText(label)
    .closest('li');

describe('Recettes', () => {
  it('liste les quatre recettes du carnet et recherche par ingrédient', async () => {
    renderAt('/recettes');
    const list = await screen.findByRole('list', { name: 'Recettes' });
    expect(within(list).getAllByRole('link')).toHaveLength(4);
    // Chaque carte affiche la photo de la recette et son état de conformité.
    for (const card of within(list).getAllByRole('link')) {
      expect(card.querySelector('img')?.getAttribute('src')).toMatch(/\.webp$/);
    }
    // Fajitas : 3 galettes par portion (185 g) dépassent les 150 g de féculents du programme.
    expect(within(list).getByText('Fajitas mexicaines au poulet').closest('a')).toHaveTextContent(
      'À ajuster',
    );
    expect(within(list).getByText('Pâtes à la bolognaise').closest('a')).toHaveTextContent(
      'Conforme',
    );
    const cod = within(list)
      .getByText('Cabillaud, pommes de terre rôties et sauce citron')
      .closest('a');
    expect(cod?.querySelector('img')?.getAttribute('src')).toMatch(/cod-roasted-potatoes/);
    expect(cod).toHaveTextContent('50 min · 2 portions');

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Rechercher une recette' }),
      'cabillaud',
    );
    expect(
      within(screen.getByRole('list', { name: 'Recettes' }))
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual([expect.stringContaining('Cabillaud')]);
  });

  it('affiche la fiche avec la conformité au programme, par portion', async () => {
    renderAt(recipePath(RECIPE_IDS.chickenMushrooms));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Poulet à la crème et aux champignons',
      }),
    ).toBeInTheDocument();

    expect(checkRow('Viande, poisson ou œufs')).toHaveTextContent('Conforme');
    expect(checkRow('Viande, poisson ou œufs')).toHaveTextContent('Objectif : environ 150 g cru');
    expect(checkRow('Viande, poisson ou œufs')).toHaveTextContent(/150 g cru$/);
    expect(checkRow('Féculents')).toHaveTextContent('Objectif : 150 g cru');
    expect(checkRow('Matières grasses')).toHaveTextContent(
      /Objectif : environ 3 portions.*3 portions$/,
    );
    expect(checkRow('Produit laitier')).toHaveTextContent('Conforme');
    expect(checkRow('Fruit')).toHaveTextContent('Fruit au choix');

    const steps = screen.getByRole('heading', { name: 'Préparation' }).nextElementSibling;
    expect(steps?.querySelectorAll('li')).toHaveLength(9);
    // Le dessert est affiché dans la section Ingrédients, pour la recette entière (2 portions).
    const dessert = screen.getByRole('list', { name: 'Dessert' });
    expect(
      screen.getByRole('heading', { name: 'Ingrédients' }).closest('section'),
    ).toContainElement(dessert);
    expect(
      within(dessert).getByText('Yaourt nature (reste de la portion)').closest('li'),
    ).toHaveTextContent(/62,5 g par repas.*125 g$/);
    expect(within(dessert).getByText('Fruit au choix').closest('li')).toHaveTextContent(
      /1 portion par repas.*2 portions$/,
    );
  });

  it('affiche les quantités pour une portion', async () => {
    renderAt(recipePath(RECIPE_IDS.chickenMushrooms));
    const list = await screen.findByRole('list', { name: 'Ingrédients de la recette' });
    expect(within(list).getByText('Blanc de poulet').closest('li')).toHaveTextContent('300 g cru');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Pour 1 portion' }));
    expect(within(list).getByText('Blanc de poulet').closest('li')).toHaveTextContent('150 g cru');
    expect(within(list).getByText('Sel').closest('li')).toHaveTextContent(/^SelSelon les goûts$/);
    const dessert = screen.getByRole('list', { name: 'Dessert' });
    expect(
      within(dessert).getByText('Yaourt nature (reste de la portion)').closest('li'),
    ).toHaveTextContent(/^Yaourt nature \(reste de la portion\)62,5 g$/);
    expect(within(dessert).getByText('Fruit au choix').closest('li')).toHaveTextContent(
      '1 portion',
    );
  });

  it('adapte une recette au programme et l’enregistre', async () => {
    const recipe = await storage.recipes.getById(RECIPE_IDS.chickenMushrooms);
    if (!recipe) throw new Error('recette absente');
    // 400 g de poulet au lieu de 300 g.
    await storage.recipes.put({
      ...recipe,
      ingredients: recipe.ingredients.map((line) =>
        line.ingredientId === seedId('ingredient', 'chicken-breast')
          ? { ...line, quantity: { amount: 400, unit: 'g', state: 'raw' } }
          : line,
      ),
    });

    renderAt(recipePath(RECIPE_IDS.chickenMushrooms));
    await screen.findByRole('heading', { level: 1, name: /Poulet à la crème/ });
    expect(checkRow('Viande, poisson ou œufs')).toHaveTextContent('Au-dessus');

    await userEvent.click(screen.getByRole('button', { name: 'Adapter au programme' }));
    expect(screen.getByText('Blanc de poulet : 400 g cru → 300 g cru')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Appliquer' }));

    expect(await screen.findByText('Recette adaptée au programme')).toBeInTheDocument();
    expect(checkRow('Viande, poisson ou œufs')).toHaveTextContent('Conforme');
    const saved = await storage.recipes.getById(RECIPE_IDS.chickenMushrooms);
    expect(saved?.ingredients[0]?.quantity?.amount).toBe(300);
  });

  it('duplique une recette', async () => {
    const router = renderAt(recipePath(RECIPE_IDS.bolognese));
    await userEvent.click(await screen.findByRole('button', { name: 'Dupliquer la recette' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pâtes à la bolognaise (copie)' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).not.toBe(recipePath(RECIPE_IDS.bolognese));
    expect(await storage.recipes.getAll()).toHaveLength(5);
    const copy = (await storage.recipes.getAll()).find((r) => r.name.endsWith('(copie)'));
    expect(copy?.imageId).toBe('seed:recipe-image:pasta-bolognese');
    expect(document.querySelector('main img')?.getAttribute('src')).toMatch(/pasta-bolognese/);
  });
});

describe('Édition de recette', () => {
  it('crée une recette avec un ingrédient puis ouvre sa fiche', async () => {
    renderAt('/recettes/nouvelle');
    await userEvent.type(await screen.findByRole('textbox', { name: 'Nom' }), 'Omelette');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la recette' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ajoutez au moins un ingrédient.');

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un ingrédient' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Ingrédient' }), 'Saumon');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Quantité (recette entière)' }),
      '360',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la recette' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Omelette' })).toBeInTheDocument();
    expect(screen.getByText('Recette créée')).toBeInTheDocument();
    // Recette sans photo : emplacement neutre, aucune image cassée.
    expect(document.querySelector('main img')).toBeNull();
  });

  it('remplace un ingrédient par un équivalent avec la quantité du carnet', async () => {
    renderAt(`${recipePath(RECIPE_IDS.chickenMushrooms)}/modifier`);
    const list = await screen.findByRole('list', { name: 'Ingrédients de la recette' });
    await userEvent.click(within(list).getByRole('button', { name: /Blanc de poulet/ }));

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Équivalent' }), 'Saumon');
    expect(screen.getByText('≈ 360 g cru')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remplacer' }));
    expect(screen.getByRole('combobox', { name: 'Ingrédient' })).toHaveDisplayValue('Saumon');
    expect(screen.getByRole('textbox', { name: 'Quantité (recette entière)' })).toHaveValue('360');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la recette' }));
    expect(await screen.findByText('Recette modifiée')).toBeInTheDocument();
    const saved = await storage.recipes.getById(RECIPE_IDS.chickenMushrooms);
    expect(saved?.ingredients[0]).toMatchObject({
      ingredientId: seedId('ingredient', 'salmon'),
      quantity: { amount: 360, unit: 'g', state: 'raw' },
    });
  });

  it('supprime une recette après confirmation', async () => {
    const router = renderAt(`${recipePath(RECIPE_IDS.fajitas)}/modifier`);
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer la recette' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await screen.findByText('Recette supprimée')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/recettes');
    expect(await storage.recipes.getById(RECIPE_IDS.fajitas)).toBeUndefined();
  });

  it('ajoute un accompagnement « au choix » qui compte dans la conformité', async () => {
    // La bolognaise a déjà 1 fruit au choix : on en ajoute un second via l'éditeur, puis on
    // vérifie qu'il est enregistré et compté (2 portions de fruit).
    renderAt(`${recipePath(RECIPE_IDS.bolognese)}/modifier`);
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter au dessert' }));
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Type' }),
      'Au choix dans une famille (ex. fruit)',
    );
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Famille' }), 'Fruits');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    const sides = screen.getByRole('list', { name: 'Dessert' });
    expect(within(sides).getAllByText('Fruits au choix')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la recette' }));

    expect(await screen.findByText('Recette modifiée')).toBeInTheDocument();
    const saved = await storage.recipes.getById(RECIPE_IDS.bolognese);
    expect(saved?.accompaniments?.at(-1)).toMatchObject({
      label: 'Fruits au choix',
      target: { type: 'equivalence', tableId: 'seed:equivalence:fruit' },
      quantityPerPortion: { amount: 1, unit: 'portion' },
    });
    // La fiche se recharge après l'enregistrement : attendre l'analyse avant de la lire.
    await screen.findByRole('list', { name: 'Contrôles du programme' });
    expect(checkRow('Fruit')).toHaveTextContent('2 portions');
  });
});
