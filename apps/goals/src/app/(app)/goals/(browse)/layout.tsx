import { Suspense } from "react";

import { requireSession } from "@/lib/session";
import { GoalList } from "@/components/goals/goal-list";
import { GoalListPane } from "@/components/goals/goal-list-pane";

export default async function GoalsBrowseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <div
      data-wide
      className="flex flex-col gap-4 xl:gap-8 xl:has-[[data-goal-list]]:grid xl:has-[[data-goal-list]]:grid-cols-[340px_minmax(0,1fr)] xl:has-[[data-goal-list]]:items-start"
    >
      <GoalListPane>
        <Suspense fallback={null}>
          <GoalList userId={session.user.id} />
        </Suspense>
      </GoalListPane>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
