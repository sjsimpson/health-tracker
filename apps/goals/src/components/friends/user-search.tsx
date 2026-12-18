"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";

import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";

import { searchUsers, sendFriendRequest } from "@/actions/friends";

export function UserSearch() {
  const [query, setQuery] = useState("");
  const search = useAction(searchUsers, {
    onError: () => toast("Couldn't search right now. Try again in a moment."),
  });
  const [requested, setRequested] = useState<string[]>([]);
  const sendRequest = useAction(sendFriendRequest, {
    onSuccess: ({ input }) =>
      setRequested((ids) => [...ids, input.addresseeId]),
    onError: ({ input }) => {
      const name = search.result?.data?.users.find(
        (u) => u.id === input.addresseeId
      )?.name;
      toast(
        name
          ? `Couldn't send ${name} a request. Try again in a moment.`
          : "Couldn't send the request. Try again in a moment."
      );
    },
  });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    search.execute({ query: query.trim() });
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          placeholder="Name or email"
          aria-label="Search by name or email"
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
              <p className="text-sm font-medium">{u.name}</p>
              <Button
                size="sm"
                onClick={() => sendRequest.execute({ addresseeId: u.id })}
                disabled={sendRequest.isPending || requested.includes(u.id)}
              >
                {requested.includes(u.id) ? "Requested" : "Add"}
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
