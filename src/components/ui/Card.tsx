import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Card.module.scss';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  /** Balise rendue (`section` pour un bloc titré, `article` pour un élément autonome). */
  as?: 'div' | 'section' | 'article';
}

export function Card({ as: Tag = 'div', className, children, ...rest }: CardProps) {
  return (
    <Tag className={[styles.card, className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </Tag>
  );
}
