import { NavLink } from 'react-router';
import { MAIN_NAV } from '@/app/navigation';
import { Icon } from '@/components/ui';
import styles from './MainNav.module.scss';

interface MainNavProps {
  /** `bar` : barre inférieure mobile ; `inline` : liens horizontaux dans le header desktop. */
  variant: 'bar' | 'inline';
}

/** Navigation entre les trois espaces principaux. Une seule source : `MAIN_NAV`. */
export function MainNav({ variant }: MainNavProps) {
  return (
    <nav
      className={variant === 'bar' ? styles.bar : styles.inline}
      aria-label={variant === 'bar' ? 'Navigation principale (mobile)' : 'Navigation principale'}
    >
      <ul className={styles.list}>
        {MAIN_NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              <Icon name={item.icon} size={variant === 'bar' ? 22 : 20} />
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
