import { PageHeader } from "@repo/ui/components/page-header";

import { requireSession } from "@/lib/session";
import { GoalForm } from "@/components/goals/goal-form";
import { BackLink } from "@/components/layout/back-link";

export default async function NewGoalPage() {
  await requireSession();
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader
        back={<BackLink href="/goals" label="Goals" />}
        title="New goal"
      />
      <GoalForm />
    </div>
  );
}
