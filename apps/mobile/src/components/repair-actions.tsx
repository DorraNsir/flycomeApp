import { faultLabel, isPartMissing, type RepairDetail, type RepairStep } from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button } from './button';
import { Card } from './card';
import { FormError } from './form-error';
import { useRepairer, useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage } from '@/lib/use-focus-query';
import { sendToClient } from '@/lib/whatsapp';

interface RepairActionsProps {
  repair: RepairDetail;
  onChange: (repair: RepairDetail) => void;
}

/** What to do next, depending on the step of the repair. */
export function RepairActions({ repair, onChange }: RepairActionsProps) {
  const router = useRouter();
  const { client: api } = useSession();
  const account = useRepairer();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function send(path: string, body?: unknown) {
    setError(null);
    setLoading(true);
    try {
      onChange(await api.post<RepairDetail>(`/repairs/${repair.id}/${path}`, body));
    } catch (failure) {
      setError(errorMessage(failure));
    }
    setLoading(false);
  }

  const advance = (step: RepairStep) => send('steps', { step });

  // These steps cannot be undone.
  function confirm(title: string, message: string, step: RepairStep) {
    Alert.alert(title, message, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Confirmer', onPress: () => void advance(step) },
    ]);
  }

  const editQuote = () =>
    router.push({ pathname: '/reparations/[id]/devis', params: { id: repair.id } });
  const openPayment = () =>
    router.push({ pathname: '/reparations/[id]/paiement', params: { id: repair.id } });

  function renderActions() {
    switch (repair.status) {
      case 'RECEIVED':
        return (
          <Button
            title="Commencer le diagnostic"
            onPress={() => advance('START_DIAGNOSIS')}
            loading={loading}
          />
        );
      case 'DIAGNOSIS':
        if (!repair.quote.isComplete) {
          return (
            <>
              <Text style={styles.help}>
                Il manque un prix dans le devis. Complétez-le pour l&apos;envoyer au client.
              </Text>
              <Button title="Compléter le devis" onPress={editQuote} />
            </>
          );
        }
        return (
          <>
            <Button
              title="Envoyer le devis sur WhatsApp"
              variant="light"
              onPress={() => account && sendToClient('quote', repair, account)}
            />
            <Button
              title="Le client accepte le devis"
              onPress={() =>
                confirm(
                  'Accord du client',
                  'Le client est-il d’accord avec ce devis ?',
                  'ACCEPT_QUOTE',
                )
              }
              loading={loading}
            />
          </>
        );
      case 'QUOTE_ACCEPTED':
      case 'WAITING_PART':
        return (
          <>
            <Text style={styles.help}>La réparation commence quand toutes les pièces sont là.</Text>
            {repair.parts.filter(isPartMissing).map((part) => (
              <Button
                key={part.id}
                title={`Pièce reçue · ${faultLabel('HARD', part.fault)}`}
                onPress={() => send(`parts/${part.id}/receive`)}
                loading={loading}
              />
            ))}
          </>
        );
      case 'IN_REPAIR':
        return (
          <Button
            title="Terminer la réparation"
            onPress={() =>
              confirm('Réparation terminée', 'L’appareil est-il prêt à être remis ?', 'FINISH')
            }
            loading={loading}
          />
        );
      case 'READY':
        return (
          <>
            <Button
              title="Prévenir le client sur WhatsApp"
              variant="light"
              onPress={() => account && sendToClient('ready', repair, account)}
            />
            <Button title="Remettre l'appareil" onPress={openPayment} />
          </>
        );
      case 'DELIVERED':
        return <Button title="Encaisser un versement" onPress={openPayment} />;
    }
  }

  return (
    <Card title={repair.status === 'DELIVERED' ? 'Reste dû' : 'Étape suivante'}>
      {renderActions()}
      <FormError message={error} />
    </Card>
  );
}

const styles = StyleSheet.create({
  help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
