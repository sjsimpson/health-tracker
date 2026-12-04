import { headers } from "next/headers";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";

import { auth } from "@repo/auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/collapsible";
import { PageHeader } from "@repo/ui/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";

import { getProfile, getUserToday } from "@/queries/profile";
import { getTodayWeight, getWeightEntries } from "@/queries/weight";
import { DayRollover } from "@/components/goals/day-rollover";
import { BackLink } from "@/components/layout/back-link";
import { WeightChart } from "@/components/weight/weight-chart";
import { WeightForm } from "@/components/weight/weight-form";

export default async function WeightPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const [entries, today] = await Promise.all([
    getWeightEntries(session!.user.id),
    getUserToday(session!.user.id),
  ]);
  const [todayEntry, profile] = await Promise.all([
    getTodayWeight(session!.user.id, today),
    getProfile(session!.user.id),
  ]);

  return (
    <div className="space-y-6">
      <DayRollover timeZone={profile!.timezone} />
      <PageHeader
        back={<BackLink href="/profile" label="You" />}
        title="Weight"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log Today&apos;s Weight</CardTitle>
        </CardHeader>
        <CardContent>
          <WeightForm
            date={today}
            currentWeight={todayEntry ? Number(todayEntry.weight) : undefined}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <WeightChart
            entries={entries}
            goalWeight={profile?.goalWeight ? Number(profile.goalWeight) : null}
          />
        </CardContent>
      </Card>

      <Collapsible defaultOpen={false}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex w-full items-center justify-between">
              <CardTitle className="text-base">History</CardTitle>
              <CaretDown
                size={16}
                className="text-muted-foreground transition-transform data-[panel-open]:rotate-180"
              />
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {entries.length === 0 ? (
                <p className="text-muted-foreground text-sm">No entries yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Weight</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-muted-foreground">
                          {entry.date}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {entry.weight} lbs
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
