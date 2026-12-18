"use client";

import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";

import { sendFriendRequest } from "@/actions/friends";

export function InviteCard({
  inviter,
}: {
  inviter: { id: string; name: string; status: "none" | "pending" | "friends" };
}) {
  const router = useRouter();
  const send = useAction(sendFriendRequest, {
    onSuccess: () => router.replace("/friends"),
    onError: () =>
      toast(`Couldn't send ${inviter.name} a request. Try again in a moment.`),
  });

  return (
    <Card className="flex-row items-center gap-3 px-4 py-3">
      <p className="flex-1 text-sm">
        {inviter.status === "friends" ? (
          <>You and {inviter.name} are already friends.</>
        ) : inviter.status === "pending" ? (
          <>There&apos;s already a request between you and {inviter.name}.</>
        ) : (
          <>
            <span className="font-semibold">{inviter.name}</span> invited you to
            be friends.
          </>
        )}
      </p>
      {inviter.status === "none" && (
        <Button
          loading={send.isPending}
          onClick={() => send.execute({ addresseeId: inviter.id })}
        >
          Add {inviter.name}
        </Button>
      )}
    </Card>
  );
}
