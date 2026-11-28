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
import { formatPeriod, toIsoDate } from '@/domain/meal-planner/dates';
import type { ManualShoppingItem } from '@/domain/models';
import {
  formatShoppingQuantity,
  groupByCategory,
  shoppingProgress,
  type ShoppingLine,
} from '@/domain/shopping/shopping-list';
import { GeneratedItemSheet, ManualItemSheet, PeriodSheet } from './ShoppingSheets';
import { useShoppingList } from './useShoppingList';
import styles from './Shopping.module.scss';

type Editing =
  | { kind: 'generated'; line: ShoppingLine }
  | { kind: 'manual'; item?: ManualShoppingItem }
  | { kind: 'period' }
  | null;

/**
 * Courses › À acheter : liste calculée depuis le planning et le programme, pensée pour le
 * magasin (grandes lignes à cocher d'un geste, progression, produits pris masquables).
 */
export function ShoppingListView() {
  const shopping = useShoppingList();
  const [hideChecked, setHideChecked] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const today = toIsoDate(new Date());
  const close = () => {
    setEditing(null);
  };

  if (shopping.status === 'loading') return <LoadingState label="Calcul de la liste…" />;
  if (shopping.status === 'error') {
    return <ErrorState message="La liste n'a pas pu être calculée." onRetry={shopping.reload} />;
  }

  const { period, lines, meals } = shopping;
  const recipeMeals = meals.filter((m) => m.kind === 'recipe').length;
  const fixedMeals = meals.length - recipeMeals;
  const progress = shoppingProgress(lines);
  const groups = groupByCategory(hideChecked ? lines.filter((l) => !l.checked) : lines);
  const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className={styles.view}>
      <section className={styles.summary} aria-label="Période et calcul">
        <div className={styles.periodRow}>
          <div>
            <p className={styles.periodLabel}>Courses {formatPeriod(period.start, period.end)}</p>
            <p className={styles.muted}>
              {recipeMeals} repas avec recette · {fixedMeals} repas fixes
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditing({ kind: 'period' });
            }}
          >
            Période
          </Button>
        </div>
        {shopping.rotationCount > 0 && (
          <div className={styles.notice}>
            <p>
              {shopping.rotationCount} repas de la période peuvent être planifiés avec la rotation
              du carnet.
            </p>
            <Button
              size="sm"
              onClick={() => {
                void shopping.applyRotation();
              }}
            >
              Compléter le planning
            </Button>
          </div>
        )}
      </section>

      {progress.total === 0 ? (
        <EmptyState
          icon="cart"
          title="Rien à acheter sur cette période"
          action={
            <Link to={ROUTES.planningWeek} className={styles.link}>
              Ouvrir le planning
            </Link>
          }
        >
          <p>Planifiez des recettes ou ajoutez un produit à la main.</p>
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
      {editing?.kind === 'period' && (
        <PeriodSheet
          period={period}
          today={today}
          onClose={close}
          onSave={(next) => {
            void shopping.changePeriod(next);
            close();
          }}
        />
      )}
    </div>
  );
}
