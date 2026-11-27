import { Outlet } from 'react-router';
import { AppHeader } from './AppHeader';
import { MainNav } from './MainNav';
import styles from './AppLayout.module.scss';

/** Coque de l'application : header commun, contenu, barre inférieure (mobile). */
export function AppLayout() {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main">
        Aller au contenu
      </a>
      <AppHeader />
      <main id="main" className={styles.main}>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
      <MainNav variant="bar" />
    </div>
  );
}
