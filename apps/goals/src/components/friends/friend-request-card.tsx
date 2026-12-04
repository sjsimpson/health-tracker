"use client";

import { useAction } from "next-safe-action/hooks";

import { Button } from "@repo/ui/components/button";

import { respondFriendRequest } from "@/actions/friends";

type PendingRequest = {
  id: string;
  requester: { id: string; name: string; email: string };
};

export function FriendRequestCard({ request }: { request: PendingRequest }) {
  const respond = useAction(respondFriendRequest);

  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <div>
        <p className="text-sm font-medium">{request.requester.name}</p>
        <p className="text-muted-foreground text-xs">
          {request.requester.email}
        </p>
      </div>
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
