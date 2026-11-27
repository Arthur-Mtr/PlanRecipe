import { ModulePlaceholder } from '@/components/ModulePlaceholder';

/** Vue « Semaine » : organisation des sept jours. Mêmes données que la vue Aujourd'hui. */
export function WeekView() {
  return (
    <ModulePlaceholder
      title="Semaine"
      description="Les sept jours de la semaine, le choix des recettes et la duplication de journées ou de semaines."
      icon="calendar"
      phase={6}
    />
  );
}
