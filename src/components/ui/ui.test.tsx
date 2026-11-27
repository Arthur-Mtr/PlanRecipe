import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, IconButton } from './Button';
import { Checkbox, NumberField } from './Field';
import { FilterChips } from './FilterChips';
import { SearchBar } from './SearchBar';
import { Sheet } from './Sheet';
import { ErrorState } from './StatusStates';
import { TOAST_DURATION_MS, ToastProvider } from './toast/ToastProvider';
import { useToast } from './toast/useToast';

describe('Button', () => {
  it('déclenche onClick et est de type « button » par défaut', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Enregistrer</Button>);
    const button = screen.getByRole('button', { name: 'Enregistrer' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("n'agit pas lorsqu'il est désactivé", async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled>
        Enregistrer
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('IconButton expose son libellé aux technologies d’assistance', () => {
    render(<IconButton icon="plus" label="Ajouter" />);
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeInTheDocument();
  });
});

describe('SearchBar', () => {
  function Controlled() {
    const [value, setValue] = useState('');
    return <SearchBar value={value} onChange={setValue} label="Rechercher" />;
  }

  it('saisit puis efface la recherche', async () => {
    render(<Controlled />);
    const input = screen.getByRole('searchbox', { name: 'Rechercher' });
    await userEvent.type(input, 'riz');
    expect(input).toHaveValue('riz');

    await userEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Effacer la recherche' })).not.toBeInTheDocument();
  });
});

describe('FilterChips', () => {
  function Controlled() {
    const [value, setValue] = useState<'a' | 'b' | null>(null);
    return (
      <FilterChips
        label="Catégorie"
        value={value}
        onChange={setValue}
        options={[
          { value: 'a', label: 'Féculents' },
          { value: 'b', label: 'Légumes' },
        ]}
      />
    );
  }

  it('sélectionne une option, puis la désélectionne au second appui', async () => {
    render(<Controlled />);
    const chip = screen.getByRole('button', { name: 'Féculents' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Champs de formulaire', () => {
  it('relie le libellé, l’erreur et l’état invalide au champ', () => {
    render(
      <NumberField
        label="Quantité"
        value="abc"
        onChange={() => undefined}
        suffix="g"
        error="Saisissez un nombre."
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Quantité' });
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Saisissez un nombre.');
  });

  it('coche une case via son libellé', async () => {
    const onChange = vi.fn();
    render(<Checkbox label="Facultatif" checked={false} onChange={onChange} />);
    await userEvent.click(screen.getByText('Facultatif'));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('Sheet', () => {
  function Demo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button
          onClick={() => {
            setOpen(true);
          }}
        >
          Ouvrir
        </Button>
        <Sheet
          open={open}
          onClose={() => {
            setOpen(false);
          }}
          title="Ajouter"
        >
          <p>Contenu de la feuille</p>
        </Sheet>
      </>
    );
  }

  it("n'affiche son contenu qu'une fois ouverte, et se ferme", async () => {
    render(<Demo />);
    expect(screen.queryByText('Contenu de la feuille')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    expect(screen.getByRole('heading', { name: 'Ajouter' })).toBeInTheDocument();
    expect(screen.getByText('Contenu de la feuille')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByText('Contenu de la feuille')).not.toBeInTheDocument();
  });
});

describe('Toasts', () => {
  function Trigger() {
    const toast = useToast();
    return (
      <Button
        onClick={() => {
          toast.show('Recette enregistrée');
        }}
      >
        Enregistrer
      </Button>
    );
  }

  it('affiche un message puis le masque automatiquement', () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      act(() => {
        screen.getByRole('button', { name: 'Enregistrer' }).click();
      });
      expect(screen.getByRole('status')).toHaveTextContent('Recette enregistrée');

      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS);
      });
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    } finally {
      vi.useRealTimers();
    }
  });

  it('refuse un usage hors du fournisseur', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
    vi.restoreAllMocks();
  });
});

describe('ErrorState', () => {
  it('propose de réessayer', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Oups" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Oups');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
