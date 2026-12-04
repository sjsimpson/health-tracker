import { headers } from "next/headers";

import { auth } from "@repo/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card";

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <p className="text-muted-foreground text-sm">Email</p>
            <p className="text-sm font-medium">{session!.user.email}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">Name</p>
            <p className="text-sm font-medium">{session!.user.name}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
