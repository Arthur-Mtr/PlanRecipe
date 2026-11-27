import { useId, useRef } from 'react';
import { Icon } from './Icon';
import styles from './SearchBar.module.scss';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Libellé accessible (non affiché). */
  label: string;
}

/** Champ de recherche contrôlé, avec bouton d'effacement. */
export function SearchBar({ value, onChange, placeholder, label }: SearchBarProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.wrapper} role="search">
      <label htmlFor={id} className={styles.srOnly}>
        {label}
      </label>
      <span className={styles.icon}>
        <Icon name="search" size={20} />
      </span>
      <input
        ref={inputRef}
        id={id}
        type="search"
        className={styles.input}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {value && (
        <button
          type="button"
          className={styles.clear}
          aria-label="Effacer la recherche"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <Icon name="close" size={18} />
        </button>
      )}
    </div>
  );
}
