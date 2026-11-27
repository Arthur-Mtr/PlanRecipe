import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './List.module.scss';

interface ListProps {
  children: ReactNode;
  /** Libellé accessible de la liste. */
  label?: string;
}

/** Liste groupée en carte, lignes séparées par un filet. */
export function List({ children, label }: ListProps) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  );
}

interface ListItemProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Élément à gauche (icône, case à cocher, vignette). */
  leading?: ReactNode;
  /** Élément à droite (quantité, bouton…). */
  trailing?: ReactNode;
  /** Ligne cliquable menant à une autre page. */
  to?: string;
  /** Ligne cliquable déclenchant une action. Ignoré si `to` est fourni. */
  onClick?: () => void;
}

export function ListItem({ title, subtitle, leading, trailing, to, onClick }: ListItemProps) {
  const content = (
    <>
      {leading && <span className={styles.leading}>{leading}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </span>
    </>
  );

  let main: ReactNode = <div className={styles.row}>{content}</div>;
  if (to) {
    main = (
      <Link to={to} className={`${styles.row} ${styles.interactive}`}>
        {content}
      </Link>
    );
  } else if (onClick) {
    main = (
      <button type="button" onClick={onClick} className={`${styles.row} ${styles.interactive}`}>
        {content}
      </button>
    );
  }

  return (
    <li className={styles.item}>
      {main}
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </li>
  );
}
