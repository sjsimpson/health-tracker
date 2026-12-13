import { headers } from "next/headers";
import Link from "next/link";

import { auth } from "@repo/auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { getProfile } from "@/queries/profile";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ProfileForm } from "@/components/profile/profile-form";

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const profile = await getProfile(session!.user.id);

  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader title="You" actions={<SignOutButton />} />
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

      <Card size="sm">
        <CardContent className="divide-border flex flex-col divide-y">
          <Link href="/weight" className="py-2.5 text-sm font-semibold">
            Weight
          </Link>
          <Link href="/settings" className="py-2.5 text-sm font-semibold">
            Settings
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
