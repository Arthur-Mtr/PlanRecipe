import { ModulePlaceholder } from '@/components/ModulePlaceholder';

/** Vue « À la maison » : ce que je possède. */
export function InventoryView() {
  return (
    <ModulePlaceholder
      title="À la maison"
      description="Les ingrédients disponibles chez vous et leurs quantités."
      icon="box"
      phase={7}
    />
  );
}
