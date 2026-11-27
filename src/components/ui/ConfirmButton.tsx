import { useState } from 'react';
import { Button } from './Button';
import styles from './ConfirmButton.module.scss';

interface ConfirmButtonProps {
  /** Libellé initial, ex. « Supprimer ce repas ». */
  label: string;
  /** Libellé de confirmation, ex. « Confirmer la suppression ». */
  confirmLabel?: string;
  onConfirm: () => void;
}

/** Action destructive en deux temps : un premier appui arme, un second confirme. */
export function ConfirmButton({
  label,
  confirmLabel = 'Confirmer la suppression',
  onConfirm,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <Button
        variant="danger"
        onClick={() => {
          setArmed(true);
        }}
      >
        {label}
      </Button>
    );
  }

  return (
    <div className={styles.confirm}>
      <Button variant="danger" icon="alert" onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          setArmed(false);
        }}
      >
        Annuler
      </Button>
    </div>
  );
}
