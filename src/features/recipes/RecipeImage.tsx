import type { Recipe } from '@/domain/models';
import { Icon } from '@/components/ui';
import { recipeImageUrl } from './recipe-images';
import styles from './RecipeImage.module.scss';

interface RecipeImageProps {
  recipe: Pick<Recipe, 'id' | 'imageId'>;
  /** `card` : vignette de la liste ; `hero` : bandeau en tête de fiche ; `thumb` : miniature carrée. */
  variant: 'card' | 'hero' | 'thumb';
  /** Chargement prioritaire (image visible dès l'ouverture). */
  eager?: boolean;
}

/**
 * Photo d'une recette, au format fixe (pas de saut de mise en page).
 * Décorative : le nom de la recette est toujours affiché à côté, d'où `alt=""`.
 * Sans photo, un fond neutre avec une icône garde la grille régulière.
 */
export function RecipeImage({ recipe, variant, eager = false }: RecipeImageProps) {
  const url = recipeImageUrl(recipe);
  const className = `${styles.frame} ${styles[variant]}`;

  if (!url) {
    return (
      <div className={`${className} ${styles.placeholder}`} aria-hidden="true">
        <Icon name="book" size={variant === 'hero' ? 40 : variant === 'thumb' ? 20 : 28} />
      </div>
    );
  }

  return (
    <div className={className}>
      <img
        src={url}
        alt=""
        className={styles.image}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    </div>
  );
}
