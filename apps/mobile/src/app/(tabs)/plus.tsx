import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';

export default function MoreScreen() {
  const { account, signOut } = useSession();
  // Null for a moment while logging out.
  if (!account) return null;

  const rows: [string, string][] = [
    ['Identifiant', account.identifier],
    ['Nom', `${account.firstName} ${account.lastName}`],
    ['Boutique', account.shopName],
    ['WhatsApp', `+216 ${account.whatsapp}`],
    ['E-mail', account.email],
    ['Adresse', account.address],
    ['Boutique Flycom', account.boutique.name],
  ];

  return (
    <Screen title="Plus" subtitle="Votre compte">
      <Card title="Mon compte">
        {rows.map(([label, value]) => (
          <DataRow key={label} label={label} value={value} />
        ))}
      </Card>
      <Button title="Se déconnecter" variant="light" onPress={signOut} />
    </Screen>
  );
}
