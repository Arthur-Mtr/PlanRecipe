import chickenCoconutCurry from '@/assets/recipes/chicken-coconut-curry.webp';
import chickenCreamMushrooms from '@/assets/recipes/chicken-cream-mushrooms.webp';
import chickenFajitas from '@/assets/recipes/chicken-fajitas.webp';
import codRoastedPotatoes from '@/assets/recipes/cod-roasted-potatoes.webp';
import pastaBolognese from '@/assets/recipes/pasta-bolognese.webp';
import salmonTeriyaki from '@/assets/recipes/salmon-teriyaki.webp';
import { RECIPE_IDS, recipeImageId } from '@/data/seeds/recipes';
import type { Recipe } from '@/domain/models';

/**
 * Photos des recettes du carnet, incluses dans l'application (disponibles hors connexion).
 * Clé : `Recipe.imageId`. Une future photo importée par l'utilisateur utilisera le même champ
 * (stockage local à prévoir).
 */
const BUNDLED_IMAGES: Record<string, string> = {
  [recipeImageId('chicken-cream-mushrooms')]: chickenCreamMushrooms,
  [recipeImageId('pasta-bolognese')]: pastaBolognese,
  [recipeImageId('salmon-teriyaki')]: salmonTeriyaki,
  [recipeImageId('chicken-fajitas')]: chickenFajitas,
  [recipeImageId('chicken-coconut-curry')]: chickenCoconutCurry,
  [recipeImageId('cod-roasted-potatoes')]: codRoastedPotatoes,
};

/** Recettes du carnet enregistrées avant l'ajout des photos (sans `imageId`). */
const IMAGE_BY_RECIPE_ID: Record<string, string> = {
  [RECIPE_IDS.chickenMushrooms]: recipeImageId('chicken-cream-mushrooms'),
  [RECIPE_IDS.bolognese]: recipeImageId('pasta-bolognese'),
  [RECIPE_IDS.salmonTeriyaki]: recipeImageId('salmon-teriyaki'),
  [RECIPE_IDS.fajitas]: recipeImageId('chicken-fajitas'),
  [RECIPE_IDS.curry]: recipeImageId('chicken-coconut-curry'),
  [RECIPE_IDS.cod]: recipeImageId('cod-roasted-potatoes'),
};

/** Identifiant de photo effectif d'une recette (champ `imageId`, sinon recette du carnet). */
export function recipeImageKey(recipe: Pick<Recipe, 'id' | 'imageId'>): string | undefined {
  return recipe.imageId ?? IMAGE_BY_RECIPE_ID[recipe.id];
}

/** URL de la photo d'une recette, ou `undefined` si elle n'en a pas. */
export function recipeImageUrl(recipe: Pick<Recipe, 'id' | 'imageId'>): string | undefined {
  const key = recipeImageKey(recipe);
  return key ? BUNDLED_IMAGES[key] : undefined;
}
