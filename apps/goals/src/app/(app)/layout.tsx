import { requireSession } from "@/lib/session";
import { AppNav } from "@/components/layout/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <div className="bg-dots flex min-h-full flex-1 flex-col md:flex-row">
      <AppNav userName={session.user.name} />
      <main className="mx-auto w-full max-w-3xl min-w-0 flex-1 px-4 pt-5 pb-28 md:px-10 md:pt-8 md:pb-12 xl:has-[[data-wide]]:max-w-6xl">
        {children}
      </main>
    </div>
  );
}
