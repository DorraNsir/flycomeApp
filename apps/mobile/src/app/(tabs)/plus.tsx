import { isPro, type RepairerCredit } from '@flycome/shared';
import { useCallback } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CreditRows } from '@/components/credit-rows';
import { DataRow } from '@/components/data-row';
import { Screen } from '@/components/screen';
import { formatDate } from '@/lib/format';
import { useRepairer, useSession } from '@/lib/session';
import { useFocusQuery } from '@/lib/use-focus-query';

export default function MoreScreen() {
  const { client, signOut } = useSession();
  const account = useRepairer();
  const load = useCallback(() => client.get<RepairerCredit>('/credit'), [client]);
  const { data: credit } = useFocusQuery(load);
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
      {credit && (
        <Card title="Mon compte chez Flycom">
          <CreditRows credit={credit} />
          {credit.proUntil && isPro(credit) && (
            <DataRow label="Version Pro" value={`Jusqu'au ${formatDate(credit.proUntil)}`} />
          )}
        </Card>
      )}
      <Button title="Se déconnecter" variant="light" onPress={signOut} />
    </Screen>
  );
}
