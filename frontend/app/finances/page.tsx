import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { FinanceBoard } from "@/features/finance/components/FinanceBoard";
import { demoHotel } from "@/lib/demo/hotel";
import { formatEuros } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Finances" };

export default function FinancePage() {
  return (
    <>
      <PageHeader
        eyebrow="Gestion"
        title="Finances"
        description="Recettes, dépenses et clôture de la journée. Tous les montants sont stockés en centimes entiers, jamais en flottants."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone="brass">Budget {formatEuros(demoHotel.budgetCents)}</Badge>
            <Badge tone="neutral">{demoHotel.currency}</Badge>
          </div>
        }
      />
      <FinanceBoard />
    </>
  );
}
