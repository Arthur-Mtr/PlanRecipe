import { ModulePlaceholder } from '@/components/ModulePlaceholder';

/** Vue « Aujourd'hui » : écran d'accueil. Partage les données du planning avec la vue Semaine. */
export function TodayView() {
  return (
    <ModulePlaceholder
      title="Aujourd'hui"
      description="Les repas de la journée, le prochain repas, les quantités et les instructions de préparation."
      icon="sun"
      phase={6}
    />
  );
}
