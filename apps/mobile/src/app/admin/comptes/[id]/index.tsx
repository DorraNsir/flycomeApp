import {
  type CredentialsResponse,
  isCreditWatched,
  isPro,
  type ManagedRepairerDetail,
  type RepairerStatus,
} from '@flycome/shared';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CreditRows } from '@/components/credit-rows';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { useAdminSummary } from '@/lib/admin-summary';
import { formatDate, formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';
import { sendCredentials } from '@/lib/whatsapp';

const STATUS_LABELS: Record<RepairerStatus, string> = {
  PENDING: 'À valider',
  ACTIVE: 'Actif',
  REFUSED: 'Refusé',
};

type Action = 'approve' | 'credentials' | 'refuse' | 'reopen' | 'pro-month';

export default function AdminRepairerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { client } = useSession();
  const { refresh: refreshSummary } = useAdminSummary();
  const load = useCallback(
    () => client.get<ManagedRepairerDetail>(`/admin/repairers/${id}`),
    [client, id],
  );
  const { data: repairer, error, refresh, replace } = useFocusQuery(load);
  const [credentials, setCredentials] = useState<CredentialsResponse | null>(null);
  const [running, setRunning] = useState<Action | null>(null);
  const [isPhotoBroken, setIsPhotoBroken] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(action: Action) {
    if (running) return;
    setRunning(action);
    setActionError(null);
    const path = `/admin/repairers/${id}/${action}`;
    try {
      if (action === 'approve' || action === 'credentials') {
        const result = await client.post<CredentialsResponse>(path);
        setCredentials(result);
        replace(result.repairer);
      } else {
        const body = action === 'pro-month' ? { expectedProUntil: repairer?.proUntil } : {};
        replace(await client.post<ManagedRepairerDetail>(path, body));
        if (action !== 'pro-month') setCredentials(null);
      }
      void refreshSummary();
    } catch (failure) {
      setActionError(errorMessage(failure));
      void refresh();
    }
    setRunning(null);
  }

  function confirm(action: Action, title: string, message: string) {
    Alert.alert(title, message, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Confirmer',
        style: action === 'refuse' ? 'destructive' : 'default',
        onPress: () => void run(action),
      },
    ]);
  }

  if (!repairer) {
    return (
      <Screen title="Compte réparateur" canGoBack padBottom>
        {error ? (
          <LoadError message={error} onRetry={refresh} />
        ) : (
          <ActivityIndicator color={colors.black} />
        )}
      </Screen>
    );
  }

  const name = `${repairer.firstName} ${repairer.lastName}`;
  return (
    <Screen
      // Back to the top when the login appears there.
      key={credentials?.password}
      title={name}
      subtitle={STATUS_LABELS[repairer.status]}
      canGoBack
      padBottom
    >
      <FormError message={actionError ?? error} />

      {credentials && (
        <Card title="Accès du réparateur">
          <DataRow label="Identifiant" value={credentials.identifier} strong />
          <DataRow label="Mot de passe" value={credentials.password} strong />
          <Text style={styles.note}>
            Le mot de passe ne sera plus affiché après cette page. Envoyez-le maintenant.
          </Text>
          <Button title="Envoyer par WhatsApp" onPress={() => void sendCredentials(credentials)} />
        </Card>
      )}

      <Card title="Informations">
        {repairer.identifier && <DataRow label="Identifiant" value={repairer.identifier} />}
        <DataRow label="Boutique" value={repairer.shopName} />
        <DataRow label="WhatsApp" value={`+216 ${repairer.whatsapp}`} />
        <DataRow label="E-mail" value={repairer.email} />
        <DataRow label="Adresse" value={repairer.address} />
        <DataRow label="Boutique Flycom" value={repairer.boutique.name} />
        <DataRow label="Inscription" value={formatDateTime(repairer.createdAt)} />
      </Card>

      <Card title="Patente">
        {!repairer.hasPatente ? (
          <Text style={styles.missing}>Patente manquante</Text>
        ) : isPhotoBroken ? (
          <Text style={styles.missing}>{"La photo n'a pas pu être affichée."}</Text>
        ) : (
          <Image
            accessibilityLabel="Photo de la patente"
            source={client.image(`/admin/repairers/${id}/patente`)}
            style={styles.patente}
            contentFit="contain"
            // An official document: never saved on the phone.
            cachePolicy="memory"
            onError={() => setIsPhotoBroken(true)}
          />
        )}
      </Card>

      {repairer.status !== 'PENDING' && (
        <Card title="Crédit">
          <CreditRows credit={repairer} />
          {isCreditWatched(repairer) && <Text style={styles.missing}>Crédit à surveiller</Text>}
          <Button
            title="Gérer le crédit"
            variant="light"
            onPress={() => router.push({ pathname: '/admin/comptes/[id]/credit', params: { id } })}
          />
        </Card>
      )}

      {repairer.status === 'ACTIVE' && (
        <Card title="Version Pro">
          <Text style={styles.pro}>
            {repairer.proUntil === null
              ? 'Jamais offerte à ce réparateur.'
              : isPro(repairer)
                ? `Active jusqu'au ${formatDate(repairer.proUntil)}`
                : `Terminée le ${formatDate(repairer.proUntil)}`}
          </Text>
          <Button
            title="Offrir un mois"
            variant="light"
            loading={running === 'pro-month'}
            onPress={() =>
              confirm(
                'pro-month',
                'Offrir un mois de version Pro ?',
                isPro(repairer) ? "Le mois s'ajoute à la date de fin." : `Offert à ${name}.`,
              )
            }
          />
        </Card>
      )}

      {repairer.status === 'PENDING' && (
        <>
          <Button
            title="Accepter"
            loading={running === 'approve'}
            onPress={() =>
              confirm('approve', 'Accepter ce compte ?', `${name} pourra ouvrir son espace.`)
            }
          />
          <Button
            title="Refuser"
            variant="light"
            loading={running === 'refuse'}
            onPress={() =>
              confirm('refuse', 'Refuser ce compte ?', `${name} ne pourra pas se connecter.`)
            }
          />
        </>
      )}
      {repairer.status === 'ACTIVE' && (
        <>
          {!credentials && (
            <Button
              title="Nouveau mot de passe"
              variant="light"
              loading={running === 'credentials'}
              onPress={() =>
                confirm(
                  'credentials',
                  'Créer un nouveau mot de passe ?',
                  `L'ancien ne marchera plus et ${name} sera déconnecté.`,
                )
              }
            />
          )}
          <Button
            title="Bloquer le compte"
            variant="light"
            loading={running === 'refuse'}
            onPress={() =>
              confirm('refuse', 'Bloquer ce compte ?', `${name} sera déconnecté de son espace.`)
            }
          />
        </>
      )}
      {repairer.status === 'REFUSED' && (
        <Button
          title="Remettre en validation"
          loading={running === 'reopen'}
          onPress={() => void run('reopen')}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 13, color: colors.textMuted },
  patente: {
    width: '100%',
    height: 260,
    borderRadius: radius.small,
    backgroundColor: colors.background,
  },
  pro: { fontSize: 14, color: colors.text },
  missing: { fontSize: 14, fontWeight: '800', color: '#A34700' },
});
