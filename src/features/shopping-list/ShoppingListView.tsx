import { useState } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/navigation';
import {
  Button,
  Checkbox,
  ConfirmButton,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  LoadingState,
} from '@/components/ui';
import type { ManualShoppingItem } from '@/domain/models';
import {
  formatShoppingQuantity,
  groupByCategory,
  shoppingProgress,
  type ShoppingLine,
} from '@/domain/shopping/shopping-list';
import { GeneratedItemSheet, ManualItemSheet } from './ShoppingSheets';
import { useShoppingList } from './useShoppingList';
import styles from './Shopping.module.scss';

type Editing =
  { kind: 'generated'; line: ShoppingLine } | { kind: 'manual'; item?: ManualShoppingItem } | null;

/**
 * Courses › À acheter : liste calculée depuis les recettes choisies dans l'espace Recettes, pensée pour le
 * magasin (grandes lignes à cocher d'un geste, progression, produits pris masquables).
 */
export function ShoppingListView() {
  const shopping = useShoppingList();
  const [hideChecked, setHideChecked] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const close = () => {
    setEditing(null);
  };

  if (shopping.status === 'loading') return <LoadingState label="Calcul de la liste…" />;
  if (shopping.status === 'error') {
    return <ErrorState message="La liste n'a pas pu être calculée." onRetry={shopping.reload} />;
  }

  const { lines, selected } = shopping;
  const progress = shoppingProgress(lines);
  const groups = groupByCategory(hideChecked ? lines.filter((l) => !l.checked) : lines);
  const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className={styles.view}>
      <section className={styles.summary} aria-label="Recettes choisies">
        <div className={styles.periodRow}>
          <div>
            <p className={styles.periodLabel}>
              {selected.length} recette{selected.length > 1 ? 's' : ''} choisie
              {selected.length > 1 ? 's' : ''}
            </p>
            <p className={styles.muted}>Les produits se mettent à jour à chaque changement.</p>
          </div>
          <Link to={ROUTES.libraryRecipes} className={styles.link}>
            Choisir des recettes
          </Link>
        </div>
        {selected.length > 0 && (
          <ul className={styles.chosen} aria-label="Recettes choisies">
            {selected.map(({ recipe, portions }) => (
              <li key={recipe.id}>
                <span className={styles.chosenName}>{recipe.name}</span>
                <span className={styles.stepper}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    aria-label={`Une portion de moins : ${recipe.name}`}
                    disabled={portions <= 1}
                    onClick={() => {
                      void shopping.setPortions(recipe.id, portions - 1);
                    }}
                  >
                    −
                  </button>
                  <span className={styles.portions}>
                    {portions} portion{portions > 1 ? 's' : ''}
                  </span>
                  <button
                    type="button"
                    className={styles.stepButton}
                    aria-label={`Une portion de plus : ${recipe.name}`}
                    onClick={() => {
                      void shopping.setPortions(recipe.id, portions + 1);
                    }}
                  >
                    +
                  </button>
                  <IconButton
                    icon="close"
                    label={`Retirer ${recipe.name}`}
                    onClick={() => {
                      void shopping.removeRecipe(recipe.id);
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {progress.total === 0 ? (
        <EmptyState
          icon="cart"
          title="Rien à acheter"
          action={
            <Link to={ROUTES.libraryRecipes} className={styles.link}>
              Choisir des recettes
            </Link>
          }
        >
          <p>Choisissez des recettes ou ajoutez un produit à la main.</p>
        </EmptyState>
      ) : (
        <>
          <div className={styles.progress}>
            <div className={styles.progressText}>
              <span>
                <strong>{progress.done}</strong> / {progress.total} produits
              </span>
              <span>{percent} %</span>
            </div>
            <div
              className={styles.progressBar}
              role="progressbar"
              aria-label="Avancement des courses"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.done}
            >
              <span style={{ width: `${String(percent)}%` }} />
            </div>
          </div>

          <div className={styles.controls}>
            <Checkbox
              label="Masquer les produits pris"
              checked={hideChecked}
              onChange={setHideChecked}
            />
          </div>

          {groups.map((group) => (
            <section key={group.category} className={styles.group} aria-label={group.category}>
              <h3 className={styles.groupTitle}>
                {group.category}
                <span className={styles.groupCount}>
                  {group.lines.filter((l) => l.checked).length}/{group.lines.length}
                </span>
              </h3>
              <ul className={styles.lines}>
                {group.lines.map((line) => (
                  <li key={line.key} className={line.checked ? styles.checked : undefined}>
                    <button
                      type="button"
                      className={styles.line}
                      aria-pressed={line.checked}
                      onClick={() => {
                        void shopping.toggle(line);
                      }}
                    >
                      <span className={styles.box} aria-hidden="true">
                        {line.checked && <Icon name="check" size={18} />}
                      </span>
                      <span className={styles.lineText}>
                        <span className={styles.lineLabel}>{line.label}</span>
                        {(line.note || line.overridden) && (
                          <span className={styles.lineNote}>
                            {[line.overridden ? 'Quantité modifiée' : undefined, line.note]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </span>
                      <span className={styles.lineQuantity}>
                        {line.quantity ? formatShoppingQuantity(line.quantity) : 'Selon les goûts'}
                      </span>
                    </button>
                    <IconButton
                      icon="edit"
                      label={`Modifier ${line.label}`}
                      onClick={() => {
                        if (line.source === 'generated') {
                          setEditing({ kind: 'generated', line });
                        } else {
                          setEditing({
                            kind: 'manual',
                            item: {
                              id: line.key.replace('manual|', ''),
                              label: line.label,
                              shoppingCategory: line.category,
                              checked: line.checked,
                              ...(line.quantity ? { quantity: line.quantity } : {}),
                            },
                          });
                        }
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <div className={styles.footerActions}>
        <Button
          icon="plus"
          onClick={() => {
            setEditing({ kind: 'manual' });
          }}
        >
          Ajouter un produit
        </Button>
        {progress.done > 0 && (
          <ConfirmButton
            label="Tout décocher"
            confirmLabel="Confirmer"
            onConfirm={() => {
              void shopping.uncheckAll();
            }}
          />
        )}
      </div>

      {editing?.kind === 'generated' && (
        <GeneratedItemSheet
          line={editing.line}
          onClose={close}
          onSave={(quantity) => {
            void shopping.setOverride(editing.line.key, quantity);
            close();
          }}
        />
      )}
      {editing?.kind === 'manual' && (
        <ManualItemSheet
          item={editing.item}
          onClose={close}
          onSave={(item) => {
            void shopping.saveManual(item);
            close();
          }}
          onDelete={(id) => {
            void shopping.removeManual(id);
            close();
          }}
        />
      )}
    </div>
  );
}
