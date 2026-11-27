import styles from './FilterChips.module.scss';

export interface FilterOption<V extends string> {
  value: V;
  label: string;
}

interface FilterChipsProps<V extends string> {
  options: readonly FilterOption<V>[];
  /** Valeur sélectionnée ; `null` = aucun filtre. */
  value: V | null;
  onChange: (value: V | null) => void;
  /** Libellé accessible du groupe. */
  label: string;
}

/**
 * Filtres en pastilles, sélection unique. Un second appui sur la pastille active la désélectionne.
 * Défilement horizontal sur mobile lorsque les options dépassent la largeur.
 */
export function FilterChips<V extends string>({
  options,
  value,
  onChange,
  label,
}: FilterChipsProps<V>) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            className={selected ? `${styles.chip} ${styles.selected}` : styles.chip}
            onClick={() => {
              onChange(selected ? null : option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
