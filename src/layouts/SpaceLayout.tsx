import { Outlet } from 'react-router';
import { PageHeader, SegmentedNav, type SegmentedNavItem } from '@/components/ui';
import styles from './SpaceLayout.module.scss';

interface SpaceLayoutProps {
  title: string;
  subtitle: string;
  tabs?: readonly SegmentedNavItem[];
  tabsLabel?: string;
}

/**
 * Mise en page d'un espace (Planning, Recettes, Courses) : titre, contrôle segmenté et vue
 * interne. Ne contient aucune logique métier : chaque vue appartient à son module (`features/`).
 */
export function SpaceLayout({ title, subtitle, tabs, tabsLabel }: SpaceLayoutProps) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      {tabs && tabsLabel && (
        <div className={styles.tabs}>
          <SegmentedNav items={tabs} label={tabsLabel} />
        </div>
      )}
      <Outlet />
    </>
  );
}
