"use client";

import { useAction } from "next-safe-action/hooks";

import { Button } from "@repo/ui/components/button";

import { respondFriendRequest } from "@/actions/friends";

type PendingRequest = {
  id: string;
  requester: { id: string; name: string };
};

export function FriendRequestCard({ request }: { request: PendingRequest }) {
  const respond = useAction(respondFriendRequest);

  return (
    <div className="border-border flex items-center justify-between gap-2 border-b py-2 last:border-b-0">
      <p className="text-sm font-semibold">{request.requester.name}</p>
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() =>
            respond.execute({
              friendshipId: request.id,
              action: "accepted",
            })
          }
          disabled={respond.isPending}
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            respond.execute({
              friendshipId: request.id,
              action: "rejected",
            })
          }
          disabled={respond.isPending}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}
