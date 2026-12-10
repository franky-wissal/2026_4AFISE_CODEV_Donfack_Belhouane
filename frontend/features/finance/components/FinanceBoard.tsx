import { ArrowDownRight, ArrowUpRight, Landmark, Scale, TrendingUp } from "lucide-react";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RevenueChart } from "@/features/dashboard/components/RevenueChart";
import { demoTransactions, type DemoTransactionView } from "@/lib/demo/hotel";
import { formatEuros, formatEurosExact, formatSignedEuros } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const TYPE_LABELS: Record<DemoTransactionView["type"], { label: string; tone: BadgeTone }> = {
  INCOME: { label: "Recette", tone: "success" },
  EXPENSE: { label: "Dépense", tone: "danger" },
};

export function FinanceBoard() {
  const income = demoTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const expense = demoTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const net = income - expense;
  const margin = income === 0 ? 0 : Math.round((net / income) * 100);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={TrendingUp}
          label="Encaissements"
          value={formatEuros(income)}
          hint="Nuitées, restaurant, spa"
          tone="text-success"
        />
        <SummaryCard
          icon={ArrowDownRight}
          label="Dépenses"
          value={formatEuros(expense)}
          hint="Blanchisserie, maintenance"
          tone="text-danger"
        />
        <SummaryCard
          icon={Scale}
          label="Résultat du jour"
          value={formatEuros(net)}
          hint={`Marge ${margin} %`}
          tone={net >= 0 ? "text-ink" : "text-danger"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Revenu des 7 derniers jours" description="Encaissements hors dépenses" />
          <CardBody>
            <RevenueChart />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Transactions du jour"
            description={`${demoTransactions.length} écritures · centimes entiers`}
            action={<Badge tone="brass">EUR</Badge>}
          />
          <CardBody className="pt-2">
            <ul className="divide-y divide-line">
              {demoTransactions.map((transaction) => {
                const incomeRow = transaction.type === "INCOME";
                const meta = TYPE_LABELS[transaction.type];
                return (
                  <li
                    key={transaction.id}
                    className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-1"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full",
                        incomeRow ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
                      )}
                    >
                      {incomeRow ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{transaction.label}</p>
                      <p className="font-mono text-[0.6875rem] text-ink-subtle">
                        {transaction.at} · {transaction.reference}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <span
                        className={cn(
                          "font-mono text-sm tabular-nums",
                          incomeRow ? "text-success" : "text-danger",
                        )}
                      >
                        {formatSignedEuros(incomeRow ? transaction.amountCents : -transaction.amountCents)}
                      </span>
                      <Badge tone={meta.tone} className="px-1.5 py-0 text-[0.625rem]">
                        {meta.label}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Clôture journalière" description="Calculée par le domaine au jalon M4" />
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 text-sm text-ink-muted">
            <Landmark aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brass-strong" />
            <p>
              La clôture agrège les transactions en centimes entiers puis verrouille la journée.
              Elle sera exposée par <code>POST /api/finance/daily-close</code>.
            </p>
          </div>
          <p className="shrink-0 font-mono text-sm text-ink">Solde : {formatEurosExact(net)}</p>
        </CardBody>
      </Card>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  hint: string;
  tone: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        <Icon aria-hidden="true" className={cn("size-4", tone)} />
      </div>
      <p className="mt-2 font-display text-2xl tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-xs text-ink-subtle">{hint}</p>
    </Card>
  );
}
