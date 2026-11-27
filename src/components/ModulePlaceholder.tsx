import { EmptyState, type IconName } from './ui';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  icon: IconName;
  phase: number;
}

/** Contenu provisoire d'une vue tant que son module n'est pas développé. */
export function ModulePlaceholder({ title, description, icon, phase }: ModulePlaceholderProps) {
  return (
    <EmptyState icon={icon} title={title}>
      <p>{description}</p>
      <p>Développement prévu en phase {phase} de la roadmap.</p>
    </EmptyState>
  );
}
