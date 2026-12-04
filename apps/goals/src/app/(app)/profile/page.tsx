import { headers } from "next/headers";

import { auth } from "@repo/auth";
import { getProfile } from "@/queries/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card";

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const profile = await getProfile(session!.user.id);

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-bold">Profile</h1>
      {!profile && (
        <p className="text-muted-foreground">
          Save your profile first. Your timezone decides which day your
          check-ins count for.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            profile={profile ?? null}
            userName={session!.user.name}
          />
        </CardContent>
      </Card>
    </div>
  );
}
