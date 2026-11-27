import { Link, NavLink } from 'react-router';
import { DEFAULT_ROUTE, ROUTES } from '@/app/navigation';
import { Icon } from '@/components/ui';
import { MainNav } from './MainNav';
import styles from './AppHeader.module.scss';

/**
 * Header commun : nom de l'application, navigation principale (desktop) et accès à l'espace
 * personnel. L'icône de profil n'implique aucune authentification : l'application est locale.
 */
export function AppHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to={DEFAULT_ROUTE} className={styles.brand}>
          <Icon name="leaf" />
          <span>PlanRecipe</span>
        </Link>

        <MainNav variant="inline" />

        <NavLink
          to={ROUTES.nutritionPlan}
          className={({ isActive }) =>
            isActive ? `${styles.profile} ${styles.profileActive}` : styles.profile
          }
          aria-label="Espace personnel : programme alimentaire"
          title="Programme alimentaire"
        >
          <Icon name="user" size={22} />
        </NavLink>
      </div>
    </header>
  );
}
