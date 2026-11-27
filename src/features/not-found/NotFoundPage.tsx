import { Link } from 'react-router';
import { DEFAULT_ROUTE } from '@/app/navigation';
import { EmptyState } from '@/components/ui';

export function NotFoundPage() {
  return (
    <EmptyState icon="calendar" title="Page introuvable">
      <p>
        Cette page n'existe pas. <Link to={DEFAULT_ROUTE}>Retour au planning</Link>
      </p>
    </EmptyState>
  );
}
