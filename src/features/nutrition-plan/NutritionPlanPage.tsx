import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import { PageHeader } from '@/components/ui';

/** Espace personnel : programme alimentaire (référentiel central), paramètres à venir. */
export function NutritionPlanPage() {
  return (
    <>
      <PageHeader
        title="Mon programme"
        subtitle="Quelles règles mon alimentation doit-elle respecter ?"
      />
      <ModulePlaceholder
        title="Programme alimentaire"
        description="Votre programme de référence (PDM6), ses créneaux, repas fixes ou variables et quantités."
        icon="clipboard"
        phase={3}
      />
    </>
  );
}
