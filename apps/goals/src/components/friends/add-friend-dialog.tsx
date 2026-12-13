"use client";

import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@repo/ui/components/dialog";

import { UserSearch } from "./user-search";

export function AddFriendDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="header">Add friend</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a friend</DialogTitle>
          <DialogDescription>
            Friends see which of your public goals you hit and your streaks.
            Never your numbers.
          </DialogDescription>
        </DialogHeader>
        <UserSearch />
      </DialogContent>
    </Dialog>
  );
}
