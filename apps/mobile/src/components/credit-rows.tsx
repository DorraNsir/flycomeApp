import { availableCredit, formatMoney, type RepairerCredit } from '@flycome/shared';

import { DataRow } from './data-row';

export function CreditRows({ credit }: { credit: RepairerCredit }) {
  return (
    <>
      <DataRow label="Dette" value={formatMoney(credit.debt)} strong />
      <DataRow label="Plafond de crédit" value={formatMoney(credit.creditLimit)} />
      <DataRow label="Crédit disponible" value={formatMoney(availableCredit(credit))} />
    </>
  );
}
