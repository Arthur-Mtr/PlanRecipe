import { useState } from 'react';
import { Card, List, ListItem, NumberField } from '@/components/ui';
import {
  convertEquivalent,
  referenceQuantity,
  UNAVAILABLE_REASON_LABELS,
} from '@/domain/equivalences/conversion';
import { EQUIVALENCE_FAMILY_LABELS, type ResolvedRef } from '@/domain/equivalences/references';
import { formatQuantity } from '@/domain/formatting/quantity';
import type { Quantity } from '@/domain/models';
import { formatDecimal, parseDecimal } from '@/utils/number';
import styles from './Ingredients.module.scss';

interface EquivalenceCardProps {
  ingredientName: string;
  resolved: ResolvedRef;
}

/** Unité affichée à côté du champ (« g cru », « unités », « ml »). */
function unitSuffix(template: Quantity): string {
  const text = formatQuantity({ ...template, amount: 2 }).replace(/^2\s/, '');
  return text;
}

/**
 * Équivalences d'une ligne du carnet : repères du tableau et convertisseur vers les autres
 * aliments de la même famille. Les résultats sont des repères approximatifs.
 */
export function EquivalenceCard({ ingredientName, resolved }: EquivalenceCardProps) {
  const { table, row } = resolved;
  const template = row.values[0];
  const singlePortion = table.references.length === 1 && table.references[0]?.unit === 'portion';
  const middle = row.values[Math.floor((row.values.length - 1) / 2)];
  const [amount, setAmount] = useState(middle ? formatDecimal(middle.amount) : '');

  if (!template) return null;

  const parsed = parseDecimal(amount);
  const quantity: Quantity | null =
    parsed !== null && parsed >= 0 ? { ...template, amount: parsed } : null;
  const reference = quantity ? referenceQuantity(table, row.id, quantity) : null;
  const headingId = `equivalence-${row.id}`;

  return (
    <Card as="section" className={styles.equivalence} aria-labelledby={headingId}>
      <div>
        <h3 id={headingId} className={styles.equivalenceTitle}>
          {EQUIVALENCE_FAMILY_LABELS[table.family]}
        </h3>
        <p className={styles.muted}>Ligne du carnet : {row.label}</p>
      </div>

      {!singlePortion && (
        <table className={styles.referenceTable}>
          <caption className={styles.srOnly}>Repères du carnet pour {row.label}</caption>
          <thead>
            <tr>
              <th scope="col">Référence</th>
              <th scope="col">{row.label}</th>
            </tr>
          </thead>
          <tbody>
            {table.references.map((ref, index) => {
              const value = row.values[index];
              return (
                <tr key={formatQuantity(ref)}>
                  <td>{formatQuantity(ref)}</td>
                  <td>{value ? formatQuantity(value) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {singlePortion && (
        <p>
          1 portion = <strong>{formatQuantity(template)}</strong>
        </p>
      )}

      <NumberField
        label={`Quantité de ${ingredientName}`}
        value={amount}
        onChange={setAmount}
        suffix={unitSuffix(template)}
        error={quantity ? undefined : 'Saisissez une quantité (ex. 150).'}
      />

      {reference?.status === 'converted' && (
        <p className={styles.referenceLine}>
          Soit <strong>{formatQuantity(reference.quantity)}</strong>{' '}
          {singlePortion ? '' : 'de la référence '}
          {reference.method === 'proportional' && (
            <span className={styles.muted}>(calcul proportionnel)</span>
          )}
        </p>
      )}
      {reference?.status === 'unavailable' && (
        <p className={styles.unavailable}>{UNAVAILABLE_REASON_LABELS[reference.reason]}</p>
      )}

      {quantity && reference?.status === 'converted' && (
        <List label={`Équivalents de ${ingredientName}`}>
          {table.rows
            .filter((other) => other.id !== row.id)
            .map((other) => {
              const conversion = convertEquivalent(table, row.id, quantity, other.id);
              return (
                <ListItem
                  key={other.id}
                  title={other.label}
                  subtitle={
                    conversion.status === 'converted'
                      ? conversion.method === 'proportional'
                        ? 'Calcul proportionnel'
                        : undefined
                      : 'Hors des valeurs du carnet'
                  }
                  trailing={
                    conversion.status === 'converted'
                      ? `≈ ${formatQuantity(conversion.quantity)}`
                      : '—'
                  }
                />
              );
            })}
        </List>
      )}

      <p className={styles.disclaimer}>
        Repères approximatifs issus du carnet du diététicien, pas des équivalences nutritionnelles
        exactes.
      </p>
    </Card>
  );
}
