import { Chips } from './chips';
import { useShop } from '@/lib/shop';

/** Value of the chip that shows the whole network. */
const ALL = '';

/** Switches from one shop to another (SA-10). Nothing for the admin of a single shop. */
export function BoutiqueChips() {
  const { boutiques, selected, select } = useShop();
  if (boutiques.length < 2) return null;
  return (
    <Chips
      options={[
        { value: ALL, label: 'Toutes' },
        ...boutiques.map(({ id, name }) => ({ value: id, label: name })),
      ]}
      selected={[selected?.id ?? ALL]}
      onPress={(value) => select(value === ALL ? null : value)}
    />
  );
}
