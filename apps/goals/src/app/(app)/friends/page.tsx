import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { requireSession } from "@/lib/session";
import {
  getFriends,
  getInviter,
  getPendingRequests,
  getSentRequests,
} from "@/queries/friends";
import { AddFriendDialog } from "@/components/friends/add-friend-dialog";
import { FriendCard } from "@/components/friends/friend-card";
import { FriendRequestCard } from "@/components/friends/friend-request-card";
import { InviteCard } from "@/components/friends/invite-card";

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 px-3 py-2">
      <p className="label-mono text-ink-3 pt-0.5 pb-1 text-[9.5px]">{label}</p>
      {children}
    </Card>
  );
}

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>;
}) {
  const session = await requireSession();
  const userId = session.user.id;
  const { add } = await searchParams;

  const [friends, pendingRequests, sentRequests, inviter] = await Promise.all([
    getFriends(userId),
    getPendingRequests(userId),
    getSentRequests(userId),
    add ? getInviter(userId, add) : null,
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${friends.length} friend${friends.length === 1 ? "" : "s"}${
          pendingRequests.length ? ` · ${pendingRequests.length} waiting` : ""
        }`}
        title="Friends"
        actions={<AddFriendDialog />}
      />

      {inviter && <InviteCard inviter={inviter} />}

      {pendingRequests.length > 0 && (
        <Section label="Requests">
          {pendingRequests.map((req) => (
            <FriendRequestCard
              key={req.id}
              request={{
                id: req.id,
                requester: { id: req.requester.id, name: req.requester.name },
              }}
            />
          ))}
        </Section>
      )}

      <Section label="Friends">
        {friends.length === 0 ? (
          <p className="text-muted-foreground py-3 text-sm">
            No friends yet. Add one from the header; it&apos;s more fun with
            company.
          </p>
        ) : (
          friends.map((f) => (
            <FriendCard
              key={f.friendshipId}
              data={{
                friendshipId: f.friendshipId,
                friend: {
                  id: f.friend.id,
                  name: f.friend.name,
                  image: f.friend.image,
                },
              }}
            />
          ))
        )}
      </Section>

      {sentRequests.length > 0 && (
        <Section label="Sent">
          {sentRequests.map((req) => (
            <p
              key={req.id}
              className="text-muted-foreground border-border flex justify-between border-b py-2 text-sm last:border-b-0"
            >
              {req.addressee.name}
              <span className="text-ink-3 font-mono text-[10.5px]">
                waiting
              </span>
            </p>
          ))}
        </Section>
      )}
    </div>
  );
}
