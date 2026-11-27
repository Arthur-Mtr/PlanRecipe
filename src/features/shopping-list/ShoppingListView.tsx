import { ModulePlaceholder } from '@/components/ModulePlaceholder';

/** Vue « À acheter » : ce qu'il me manque (planning − inventaire). */
export function ShoppingListView() {
  return (
    <ModulePlaceholder
      title="À acheter"
      description="La liste générée depuis le planning, après déduction de ce que vous avez à la maison."
      icon="cart"
      phase={8}
    />
  );
}
