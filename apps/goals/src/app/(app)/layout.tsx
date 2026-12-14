import { requireSession } from "@/lib/session";
import { AppNav } from "@/components/layout/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession();

  return (
    <div className="bg-dots flex min-h-full flex-1 flex-col">
      <AppNav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 md:px-6 md:pt-8 md:pb-12">
        {children}
      </main>
    </div>
  );
}
