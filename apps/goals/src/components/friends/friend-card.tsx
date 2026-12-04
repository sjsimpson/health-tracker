"use client";

import { useAction } from "next-safe-action/hooks";
import Link from "next/link";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@repo/ui/components/alert-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";

import { removeFriend } from "@/actions/friends";

type Friend = {
  friendshipId: string;
  friend: { id: string; name: string; email: string; image: string | null };
};

export function FriendCard({ data }: { data: Friend }) {
  const { friend } = data;
  const remove = useAction(removeFriend);
  const initials = friend.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="hover:bg-muted/50 flex items-center gap-3 rounded-md border px-3 py-2 transition-colors">
      <Link
        href={`/friends/${friend.id}`}
        className="flex flex-1 items-center gap-3"
      >
        <Avatar className="h-8 w-8">
          <AvatarImage src={friend.image ?? undefined} />
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">{friend.name}</p>
          <p className="text-muted-foreground text-xs">{friend.email}</p>
        </div>
      </Link>
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button size="xs" variant="destructive" disabled={remove.isPending}>
              Remove friend
            </Button>
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove friend</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {friend.name} as a friend?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                remove.execute({ friendshipId: data.friendshipId })
              }
            >
              Remove friend
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
