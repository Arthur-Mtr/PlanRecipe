import { NavLink } from 'react-router';
import styles from './SegmentedNav.module.scss';

export interface SegmentedNavItem {
  to: string;
  label: string;
}

interface SegmentedNavProps {
  items: readonly SegmentedNavItem[];
  /** Libellé accessible de la navigation (ex. « Vue du planning »). */
  label: string;
}

/**
 * Contrôle segmenté piloté par l'URL : chaque segment est un lien, l'état actif vient du routeur
 * (`aria-current="page"`). Le retour arrière du navigateur et les liens directs fonctionnent donc.
 */
export function SegmentedNav({ items, label }: SegmentedNavProps) {
  return (
    <nav aria-label={label}>
      <ul className={styles.track}>
        {items.map((item) => (
          <li key={item.to} className={styles.item}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                isActive ? `${styles.segment} ${styles.active}` : styles.segment
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
