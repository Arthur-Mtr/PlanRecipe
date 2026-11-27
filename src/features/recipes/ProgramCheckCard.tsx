import { Badge, Button, Card, List, ListItem } from '@/components/ui';
import { formatQuantity, formatQuantitySpec } from '@/domain/formatting/quantity';
import type { CheckStatus, FamilyCheck, RecipeAnalysis } from '@/domain/recipes/program-check';
import styles from './Recipes.module.scss';

interface ProgramCheckCardProps {
  analysis: RecipeAnalysis;
  planName: string | undefined;
  onAdapt: () => void;
}

const STATUS: Record<CheckStatus, { label: string; tone: 'primary' | 'neutral' } | null> = {
  ok: { label: 'Conforme', tone: 'primary' },
  below: { label: 'À compléter', tone: 'neutral' },
  above: { label: 'Au-dessus', tone: 'neutral' },
  unknown: { label: 'Non vérifiable', tone: 'neutral' },
  info: null,
};

function contributionsText(check: FamilyCheck): string | undefined {
  const issues = check.contributions.filter((c) => c.issue);
  if (issues.length > 0) {
    return issues.map((c) => `${c.ingredientName} : ${c.issue ?? ''}`).join(' · ');
  }
  const counted = check.contributions.filter((c) => c.reference).map((c) => c.ingredientName);
  if (counted.length > 0) return counted.join(', ');
  return check.target ? 'Absent de la recette' : undefined;
}

/** Objectif du programme puis ingrédients comptés (ou raisons de non-comptage). */
function checkSubtitle(check: FamilyCheck) {
  const details = contributionsText(check);
  return (
    <>
      {check.target && <span>Objectif : {formatQuantitySpec(check.target)}</span>}
      {check.target && details && <br />}
      {details}
    </>
  );
}

function checkValue(check: FamilyCheck): string {
  return check.total ? formatQuantity(check.total) : '—';
}

/** Conformité de la recette au programme, par portion. */
export function ProgramCheckCard({ analysis, planName, onAdapt }: ProgramCheckCardProps) {
  const checks = analysis.checks.filter((c) => c.target || c.contributions.length > 0);

  return (
    <Card as="section" className={styles.check} aria-labelledby="program-check-title">
      <div>
        <h2 id="program-check-title" className={styles.cardTitle}>
          Conformité au programme
        </h2>
        <p className={styles.muted}>
          Par portion
          {analysis.slot ? `, comparée au ${analysis.slot.name.toLowerCase()}` : ''}
          {planName ? ` du programme ${planName}` : ''}.
        </p>
      </div>

      {analysis.slot ? (
        <List label="Contrôles du programme">
          {checks.map((check) => {
            const status = STATUS[check.status];
            return (
              <ListItem
                key={check.key}
                title={
                  <span className={styles.checkTitle}>
                    {check.label}
                    {status && <Badge tone={status.tone}>{status.label}</Badge>}
                  </span>
                }
                subtitle={checkSubtitle(check)}
                trailing={checkValue(check)}
              />
            );
          })}
        </List>
      ) : (
        <p className={styles.muted}>Aucun repas « recette au choix » dans le programme actif.</p>
      )}

      {analysis.fatComplement && (
        <p className={styles.notice}>
          Matières grasses : il manque {analysis.fatComplement.missingPortions} portion(s).
          Complément prévu : <strong>{formatQuantity(analysis.fatComplement.perPortion)}</strong> de{' '}
          {analysis.fatComplement.ingredient.name} par portion.
        </p>
      )}
      {analysis.fatExcess !== undefined && (
        <p className={styles.notice}>
          Matières grasses : {analysis.fatExcess} portion(s) au-delà du programme.
        </p>
      )}

      <div>
        <Button variant="secondary" size="sm" onClick={onAdapt} disabled={!analysis.slot}>
          Adapter au programme
        </Button>
      </div>
      <p className={styles.disclaimer}>
        Calculs fondés sur les équivalences du carnet : repères approximatifs, pas une analyse
        nutritionnelle.
      </p>
    </Card>
  );
}
