import Link from "next/link";

import { CheckCircle } from "@phosphor-icons/react/dist/ssr";

import type { FriendDayProgress } from "@/queries/friends";

import { Avatar, AvatarFallback, AvatarImage } from "@repo/ui/components/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card";

export function FriendProgressCard({ friend }: { friend: FriendDayProgress }) {
  const completedCount = friend.goals.filter((g) => g.checkedToday).length;
  const initials = friend.friendName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card>
      <CardHeader className="pb-2">
        <Link
          href={`/friends/${friend.friendId}`}
          className="flex items-center gap-2 hover:underline"
        >
          <Avatar className="h-6 w-6">
            <AvatarImage src={friend.friendImage ?? undefined} />
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <CardTitle className="text-sm">{friend.friendName}</CardTitle>
        </Link>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground mb-2 text-xs">
          {completedCount}/{friend.goals.length} goals today
        </p>
        <div className="flex flex-wrap gap-2">
          {friend.goals.map((goal) => (
            <div
              key={goal.type}
              className="flex items-center gap-1 text-xs"
            >
              <CheckCircle
                size={14}
                weight={goal.checkedToday ? "fill" : "regular"}
                className={
                  goal.checkedToday
                    ? "text-green-500"
                    : "text-muted-foreground/30"
                }
              />
              <span
                className={
                  goal.checkedToday ? "" : "text-muted-foreground"
                }
              >
                {goal.type}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
