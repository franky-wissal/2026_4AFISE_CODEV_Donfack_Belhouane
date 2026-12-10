import { ClipboardCheck, Coffee, Wrench } from "lucide-react";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { demoEmployees, demoTasks, type DemoTaskView } from "@/lib/demo/hotel";
import { formatPercent } from "@/lib/utils/format";
import { ROLE_LABELS, TASK_STATUS_LABELS, TASK_TYPE_LABELS } from "@/features/rooms/room-status";

const TASK_STATUS_TONES: Record<DemoTaskView["status"], BadgeTone> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const TASK_ICONS = {
  CLEAN_ROOM: ClipboardCheck,
  FIX_MAINTENANCE: Wrench,
  DELIVER_ROOM_SERVICE: Coffee,
} as const;

export function PersonnelBoard() {
  const openTasks = demoTasks.filter((task) => task.status !== "COMPLETED" && task.status !== "CANCELLED");
  const averageFatigue = Math.round(
    demoEmployees.reduce((sum, employee) => sum + employee.fatigue, 0) / demoEmployees.length,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Card className="lg:sticky lg:top-24 lg:self-start">
        <CardHeader
          title="Équipe en service"
          description={`${demoEmployees.length} employés`}
          action={<Badge tone={averageFatigue > 50 ? "warning" : "success"}>Fatigue {formatPercent(averageFatigue)}</Badge>}
        />
        <CardBody>
          <ul className="divide-y divide-line">
            {demoEmployees.map((employee) => (
              <li key={employee.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-night text-xs font-semibold text-white"
                >
                  {employee.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{employee.name}</p>
                  <p className="text-xs text-ink-muted">
                    {ROLE_LABELS[employee.role]} · {employee.shift}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <ProgressBar
                      value={employee.fatigue}
                      tone={employee.fatigue > 65 ? "danger" : employee.fatigue > 45 ? "warning" : "success"}
                      label={`Fatigue de ${employee.name}`}
                      valueLabel={formatPercent(employee.fatigue)}
                      className="flex-1"
                    />
                    <span className="w-9 text-right font-mono text-[0.625rem] tabular-nums text-ink-subtle">
                      {formatPercent(employee.fatigue)}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-surface-muted px-2 py-1 font-mono text-[0.6875rem] text-ink-muted">
                  {employee.tasksOpen}/{employee.tasksDone + employee.tasksOpen}
                </span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Tâches du jour"
          description={`${openTasks.length} tâche(s) à traiter sur ${demoTasks.length}`}
        />
        <CardBody className="pt-2">
          <ul className="divide-y divide-line">
            {demoTasks.map((task) => {
              const Icon = TASK_ICONS[task.type as keyof typeof TASK_ICONS] ?? ClipboardCheck;
              return (
                <li key={task.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brass-soft text-brass-strong"
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{task.description}</p>
                    <p className="text-xs text-ink-muted">
                      {TASK_TYPE_LABELS[task.type] ?? task.type}
                      {task.roomNumber ? ` · Ch. ${task.roomNumber}` : ""} · {task.employeeName} ·{" "}
                      échéance {task.dueAt}
                    </p>
                  </div>
                  <Badge tone={TASK_STATUS_TONES[task.status]}>{TASK_STATUS_LABELS[task.status]}</Badge>
                </li>
              );
            })}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
