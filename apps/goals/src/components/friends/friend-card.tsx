"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import Link from "next/link";

import { DotsThree } from "@phosphor-icons/react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";

import { initials } from "@/lib/initials";
import { removeFriend } from "@/actions/friends";

type Friend = {
  friendshipId: string;
  friend: { id: string; name: string; image: string | null };
};

export function FriendCard({ data }: { data: Friend }) {
  const { friend } = data;
  const remove = useAction(removeFriend, {
    onError: () =>
      toast(`Couldn't remove ${friend.name}. Try again in a moment.`),
  });
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="border-border flex items-center gap-2 border-b py-1.5 last:border-b-0">
      <Link
        href={`/friends/${friend.id}`}
        className="flex min-h-11 flex-1 items-center gap-2.5"
      >
        <Avatar className="size-8">
          <AvatarImage src={friend.image ?? undefined} alt="" />
          <AvatarFallback className="text-xs">
            {initials(friend.name)}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm font-semibold">{friend.name}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`More for ${friend.name}`}
              className="size-11"
            >
              <DotsThree weight="bold" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirming(true)}
          >
            Remove friend
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {friend.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;ll stop seeing each other&apos;s goals. You can add them
              again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                remove.execute({ friendshipId: data.friendshipId })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
