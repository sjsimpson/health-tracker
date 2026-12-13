"use client";

import { Button } from "@repo/ui/components/button";

import { signOut } from "@/lib/auth-client";

export function SignOutButton() {
  return (
    <Button
      variant="header"
      onClick={() =>
        signOut({
          fetchOptions: {
            onSuccess: () => {
              window.location.href = "/login";
            },
          },
        })
      }
    >
      Sign out
    </Button>
  );
}
