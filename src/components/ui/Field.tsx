import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import styles from './Field.module.scss';

interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

interface FieldProps {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  /** Reçoit les attributs d'accessibilité à appliquer au contrôle. */
  children: (control: FieldControlProps) => ReactNode;
}

/** Enveloppe commune : libellé, aide, message d'erreur et liaisons d'accessibilité. */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');

  const control: FieldControlProps = { id };
  if (describedBy) control['aria-describedby'] = describedBy;
  if (error) control['aria-invalid'] = true;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children(control)}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

type NativeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'id'>;

interface TextFieldProps extends NativeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string | undefined;
  error?: string | undefined;
  /** Unité affichée à droite dans le champ (« g », « ml », « portion »). */
  suffix?: string | undefined;
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  suffix,
  ...rest
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <div className={styles.control}>
          <input
            type="text"
            className={suffix ? `${styles.input} ${styles.hasSuffix}` : styles.input}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
            }}
            {...rest}
            {...control}
          />
          {suffix && (
            <span className={styles.suffix} aria-hidden="true">
              {suffix}
            </span>
          )}
        </div>
      )}
    </Field>
  );
}

/**
 * Saisie numérique en texte libre (accepte « 1,5 ») : la valeur reste une chaîne et doit être
 * convertie avec `parseDecimal`. Le clavier numérique décimal est proposé sur mobile.
 */
export function NumberField(props: TextFieldProps) {
  return <TextField inputMode="decimal" autoComplete="off" {...props} />;
}

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string | undefined;
  error?: string | undefined;
  rows?: number;
  placeholder?: string;
}

/** Texte sur plusieurs lignes (étapes, remarques). */
export function TextAreaField({
  label,
  value,
  onChange,
  hint,
  error,
  rows = 4,
  placeholder,
}: TextAreaFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={value}
          rows={rows}
          placeholder={placeholder}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          {...control}
        />
      )}
    </Field>
  );
}

interface SelectFieldProps<V extends string> extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'onChange' | 'value' | 'id'
> {
  label: string;
  value: V;
  options: readonly { value: V; label: string }[];
  onChange: (value: V) => void;
  hint?: string | undefined;
  error?: string | undefined;
}

export function SelectField<V extends string>({
  label,
  value,
  options,
  onChange,
  hint,
  error,
  ...rest
}: SelectFieldProps<V>) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <select
          className={`${styles.input} ${styles.select}`}
          value={value}
          onChange={(event) => {
            const selected = options.find((o) => o.value === event.target.value);
            if (selected) onChange(selected.value);
          }}
          {...rest}
          {...control}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

interface CheckboxProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Case à cocher avec zone tactile étendue au libellé. */
export function Checkbox({ label, checked, onChange, disabled = false }: CheckboxProps) {
  return (
    <label className={styles.checkbox}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span>{label}</span>
    </label>
  );
}
