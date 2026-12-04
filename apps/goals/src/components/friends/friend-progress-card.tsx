import Link from "next/link";

import { CheckCircle, Circle } from "@phosphor-icons/react/dist/ssr";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@repo/ui/components/avatar";

import { goalColor } from "@/lib/goal-colors";
import type { FriendDayProgress } from "@/queries/friends";

export function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function FriendProgressRow({ friend }: { friend: FriendDayProgress }) {
  const done = friend.goals.filter((g) => g.checkedToday).length;

  return (
    <Link
      href={`/friends/${friend.friendId}`}
      className="border-border flex items-start gap-2.5 border-b py-2.5 last:border-b-0"
    >
      <Avatar className="size-7">
        <AvatarImage src={friend.friendImage ?? undefined} alt="" />
        <AvatarFallback className="text-[10px]">
          {initials(friend.friendName)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2 text-sm font-semibold">
          <span className="truncate">{friend.friendName}</span>
          <span className="text-ink-3 font-mono text-[10.5px] font-medium">
            {done}/{friend.goals.length} today
          </span>
        </p>
        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {friend.goals.map((goal) => (
            <li
              key={goal.id}
              className="text-muted-foreground flex items-center gap-1 text-xs"
            >
              {goal.checkedToday ? (
                <CheckCircle
                  weight="fill"
                  className="size-3.5"
                  style={{ color: goalColor(goal.type) }}
                />
              ) : (
                <Circle className="text-ink-3 size-3.5" />
              )}
              <span className="sr-only">
                {goal.checkedToday ? "done:" : "not yet:"}
              </span>
              {goal.type}
              {goal.streak > 1 && (
                <span className="text-ink-3 font-mono text-[10px]">
                  {goal.streak}d
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}
