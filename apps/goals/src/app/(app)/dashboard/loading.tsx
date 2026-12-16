import { PageSkeleton } from "@/components/layout/page-skeleton";

export default function DashboardLoading() {
  return (
    <div data-wide>
      <PageSkeleton cards={[220, 140]} />
    </div>
  );
}
