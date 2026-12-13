import { headers } from "next/headers";

import { auth } from "@repo/auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import {
  getFriends,
  getPendingRequests,
  getSentRequests,
} from "@/queries/friends";
import { FriendCard } from "@/components/friends/friend-card";
import { FriendRequestCard } from "@/components/friends/friend-request-card";
import { UserSearch } from "@/components/friends/user-search";

export default async function FriendsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session!.user.id;

  const [friends, pendingRequests, sentRequests] = await Promise.all([
    getFriends(userId),
    getPendingRequests(userId),
    getSentRequests(userId),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Friends" />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Find Friends</CardTitle>
        </CardHeader>
        <CardContent>
          <UserSearch />
        </CardContent>
      </Card>

      {pendingRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Pending Requests ({pendingRequests.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingRequests.map((req) => (
              <FriendRequestCard key={req.id} request={req} />
            ))}
          </CardContent>
        </Card>
      )}

      {sentRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Sent Requests ({sentRequests.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sentRequests.map((req) => (
              <div
                key={req.id}
                className="text-muted-foreground flex items-center justify-between rounded-md border px-3 py-2 text-sm"
              >
                <span>{req.addressee.name}</span>
                <span className="text-xs">Pending</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Friends ({friends.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {friends.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No friends yet. Search for someone above.
            </p>
          ) : (
            <div className="space-y-2">
              {friends.map((f) => (
                <FriendCard key={f.friendshipId} data={f} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
