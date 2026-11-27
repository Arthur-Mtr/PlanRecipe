import { useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmButton,
  EmptyState,
  ErrorState,
  FilterChips,
  Icon,
  IconButton,
  List,
  ListItem,
  LoadingState,
  NumberField,
  PageHeader,
  SearchBar,
  SelectField,
  Sheet,
  TextAreaField,
  TextField,
  useToast,
} from '@/components/ui';
import { parseDecimal } from '@/utils/number';
import styles from './DesignSystemPage.module.scss';

/**
 * Catalogue des composants (développement uniquement, route `/design`).
 * Sert à valider visuellement le système de design ; n'est pas inclus dans le build de production.
 */
export function DesignSystemPage() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'starches' | 'vegetables' | 'fruits' | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('150');
  const [unit, setUnit] = useState<'g' | 'ml' | 'unit'>('g');
  const [checked, setChecked] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const amountError =
    parseDecimal(amount) === null ? 'Saisissez un nombre (ex. 150 ou 1,5).' : undefined;

  return (
    <>
      <PageHeader title="Système de design" subtitle="Catalogue des composants (développement)" />

      <Section title="Boutons">
        <div className={styles.row}>
          <Button icon="plus">Principal</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="ghost">Discret</Button>
          <Button variant="danger">Supprimer</Button>
          <Button disabled>Désactivé</Button>
        </div>
        <div className={styles.row}>
          <Button size="sm" icon="plus">
            Petit
          </Button>
          <IconButton icon="search" label="Rechercher" />
          <IconButton icon="plus" label="Ajouter" variant="secondary" />
        </div>
        <Button fullWidth icon="check">
          Pleine largeur
        </Button>
      </Section>

      <Section title="Recherche et filtres">
        <SearchBar
          value={query}
          onChange={setQuery}
          label="Rechercher un ingrédient"
          placeholder="Rechercher un ingrédient…"
        />
        <FilterChips
          label="Catégorie"
          value={category}
          onChange={setCategory}
          options={[
            { value: 'starches', label: 'Féculents' },
            { value: 'vegetables', label: 'Légumes' },
            { value: 'fruits', label: 'Fruits' },
          ]}
        />
      </Section>

      <Section title="Liste">
        <List label="Exemple de liste">
          <ListItem
            title="Riz basmati"
            subtitle="Féculents · pesé cru"
            leading={<Icon name="leaf" size={20} />}
            trailing="150 g"
            onClick={() => {
              toast.show('Ligne sélectionnée', 'info');
            }}
          />
          <ListItem
            title={<Checkbox label="Blanc de poulet" checked={checked} onChange={setChecked} />}
            trailing="450 g"
          />
          <ListItem title="Ligne non interactive" subtitle="Texte secondaire" />
        </List>
      </Section>

      <Section title="Formulaire">
        <Card className={styles.form}>
          <TextField label="Nom" value={name} onChange={setName} placeholder="Ex. Riz basmati" />
          <NumberField
            label="Quantité"
            value={amount}
            onChange={setAmount}
            suffix={unit}
            error={amountError}
            hint="La virgule est acceptée."
          />
          <SelectField
            label="Unité"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'g', label: 'Grammes' },
              { value: 'ml', label: 'Millilitres' },
              { value: 'unit', label: 'Unités' },
            ]}
          />
          <Checkbox label="Ingrédient facultatif" checked={checked} onChange={setChecked} />
          <TextAreaField
            label="Préparation"
            value={name}
            onChange={setName}
            rows={3}
            hint="Texte sur plusieurs lignes (une étape par ligne)."
          />
        </Card>
      </Section>

      <Section title="Feuille modale et messages">
        <div className={styles.row}>
          <Button
            variant="secondary"
            onClick={() => {
              setSheetOpen(true);
            }}
          >
            Ouvrir la feuille
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              toast.show('Recette enregistrée');
            }}
          >
            Message de succès
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              toast.show("L'enregistrement a échoué", 'error');
            }}
          >
            Message d'erreur
          </Button>
        </div>
        <Sheet
          open={sheetOpen}
          onClose={() => {
            setSheetOpen(false);
          }}
          title="Ajouter un ingrédient"
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setSheetOpen(false);
                }}
              >
                Annuler
              </Button>
              <Button
                onClick={() => {
                  setSheetOpen(false);
                  toast.show('Ingrédient ajouté');
                }}
              >
                Enregistrer
              </Button>
            </>
          }
        >
          <TextField label="Nom" value={name} onChange={setName} />
          <NumberField label="Quantité" value={amount} onChange={setAmount} suffix={unit} />
        </Sheet>
      </Section>

      <Section title="Étiquettes et suppression">
        <div className={styles.row}>
          <Badge>Fixe</Badge>
          <Badge tone="primary">Recette au choix</Badge>
        </div>
        <ConfirmButton
          label="Supprimer"
          onConfirm={() => {
            toast.show('Suppression confirmée', 'info');
          }}
        />
      </Section>

      <Section title="États">
        <Card>
          <LoadingState />
        </Card>
        <Card>
          <ErrorState
            message="Exemple de message d'erreur."
            onRetry={() => {
              toast.show('Nouvelle tentative', 'info');
            }}
          />
        </Card>
        <EmptyState
          icon="book"
          title="Aucune recette"
          action={<Button icon="plus">Ajouter une recette</Button>}
        >
          <p>Créez votre première recette pour commencer.</p>
        </EmptyState>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}
