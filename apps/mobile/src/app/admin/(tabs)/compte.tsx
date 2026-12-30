import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';

export default function AdminAccountScreen() {
  const { account, signOut } = useSession();
  // Null for a moment while logging out.
  if (!account) return null;
  return (
    <Screen title="Compte" subtitle="Super Admin" logoLabel="ADMIN">
      <Card title="Mon compte">
        <DataRow label="Identifiant" value={account.identifier} />
        <DataRow label="Nom" value={`${account.firstName} ${account.lastName}`} />
      </Card>
      <Button title="Se déconnecter" variant="light" onPress={signOut} />
    </Screen>
  );
}
