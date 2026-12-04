"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";

import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";

import { searchUsers, sendFriendRequest } from "@/actions/friends";

export function UserSearch() {
  const [query, setQuery] = useState("");
  const search = useAction(searchUsers);
  const sendRequest = useAction(sendFriendRequest);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    search.execute({ query: query.trim() });
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          placeholder="Search by name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" disabled={search.isPending}>
          Search
        </Button>
      </form>

      {search.result?.data?.users && search.result.data.users.length > 0 && (
        <div className="space-y-2">
          {search.result.data.users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium">{u.name}</p>
                <p className="text-muted-foreground text-xs">{u.email}</p>
              </div>
              <Button
                size="sm"
                onClick={() => sendRequest.execute({ addresseeId: u.id })}
                disabled={sendRequest.isPending}
              >
                Add
              </Button>
            </div>
          ))}
        </div>
      )}

      {search.result?.data?.users && search.result.data.users.length === 0 && (
        <p className="text-muted-foreground text-sm">No users found.</p>
      )}
    </div>
  );
}
