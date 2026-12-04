import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Sans, JetBrains_Mono } from "next/font/google";

import { Toaster } from "sonner";

import { TooltipProvider } from "@repo/ui/components/tooltip";

import "./globals.css";

import { cn } from "@repo/ui/lib/utils";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-wide",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "Fremo Goals",
  description: "Track your health goals and stay accountable with friends",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fremo Goals",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fbfbf8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        archivo.variable,
        instrumentSans.variable,
        jetbrainsMono.variable
      )}
    >
      <body className="flex min-h-full flex-col">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster
          position="bottom-center"
          offset={32}
          mobileOffset={{ bottom: 96, left: 14, right: 14 }}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "bg-foreground text-background flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold shadow-[3px_3px_0_var(--sun)] md:w-[356px]",
              actionButton: "ml-auto font-bold underline",
            },
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js');
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
