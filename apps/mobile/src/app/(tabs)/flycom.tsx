import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';

export default function FlycomScreen() {
  const { account } = useSession();
  return (
    <Screen title="Flycom" subtitle={account ? `Boutique de ${account.boutique.name}` : undefined}>
      <ComingSoon
        icon="cart-outline"
        text="Vous pourrez bientôt commander vos pièces et accessoires ici."
      />
    </Screen>
  );
}
