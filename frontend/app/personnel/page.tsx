import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { PersonnelBoard } from "@/features/personnel/components/PersonnelBoard";
import { demoEmployees, demoTasks } from "@/lib/demo/hotel";

export const metadata: Metadata = { title: "Personnel" };

export default function PersonnelPage() {
  const openTasks = demoTasks.filter(
    (task) => task.status !== "COMPLETED" && task.status !== "CANCELLED",
  ).length;

  return (
    <>
      <PageHeader
        eyebrow="Opérations"
        title="Personnel"
        description="Équipes en service, fatigue et charge de travail. Une tâche terminée libère l'employé et fait avancer la propreté des chambres."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone="brass">{demoEmployees.length} employés</Badge>
            <Badge tone={openTasks > 0 ? "warning" : "success"}>{openTasks} tâches ouvertes</Badge>
          </div>
        }
      />
      <PersonnelBoard />
    </>
  );
}
