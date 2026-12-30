import {
  amountDue,
  type CredentialsResponse,
  faultLabel,
  formatMoney,
  type RepairDetail,
  type RepairerAccount,
} from '@flycome/shared';
import { Alert, Linking } from 'react-native';

function quoteMessage(repair: RepairDetail, shop: RepairerAccount): string {
  const lines = [
    `Bonjour ${repair.client.firstName},`,
    `Voici le devis pour votre ${repair.brand} ${repair.model} (ticket ${repair.reference}) :`,
    ...repair.parts.map(
      (part) => `- Pièce ${faultLabel('HARD', part.fault)} : ${formatMoney(part.price ?? 0)}`,
    ),
    `- Main-d'œuvre : ${formatMoney(repair.laborPrice ?? 0)}`,
    `Total : ${formatMoney(repair.quote.total)}`,
  ];
  if (repair.paid > 0) lines.push(`Déjà payé : ${formatMoney(repair.paid)}`);
  lines.push('Êtes-vous d’accord pour que nous commencions la réparation ?', shop.shopName);
  return lines.join('\n');
}

function readyMessage(repair: RepairDetail, shop: RepairerAccount): string {
  const due = amountDue(repair);
  return [
    `Bonjour ${repair.client.firstName},`,
    `Votre ${repair.brand} ${repair.model} (ticket ${repair.reference}) est prêt.`,
    due > 0 ? `Reste à payer : ${formatMoney(due)}` : 'Tout est déjà réglé.',
    `${shop.shopName}, ${shop.address}`,
  ].join('\n');
}

/** Opens WhatsApp with the message ready. The repairer presses send. */
export async function sendToClient(
  kind: 'quote' | 'ready',
  repair: RepairDetail,
  shop: RepairerAccount,
): Promise<void> {
  const message = kind === 'quote' ? quoteMessage(repair, shop) : readyMessage(repair, shop);
  await openWhatsApp(repair.client.phone, message);
}

/** Login of an approved repairer (SA-03). The super admin presses send. */
export async function sendCredentials({
  repairer,
  identifier,
  password,
}: CredentialsResponse): Promise<void> {
  const message = [
    `Bonjour ${repairer.firstName},`,
    'Votre compte Flycom Pro est activé.',
    `Identifiant : ${identifier}`,
    `Mot de passe : ${password}`,
    'Ne les partagez avec personne.',
    `Flycom ${repairer.boutique.name}`,
  ].join('\n');
  await openWhatsApp(repairer.whatsapp, message);
}

async function openWhatsApp(phone: string, message: string): Promise<void> {
  try {
    await Linking.openURL(`https://wa.me/216${phone}?text=${encodeURIComponent(message)}`);
  } catch {
    Alert.alert('WhatsApp', "Impossible d'ouvrir WhatsApp sur ce téléphone.");
  }
}
