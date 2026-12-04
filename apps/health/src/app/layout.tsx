import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Sans, JetBrains_Mono } from "next/font/google";

import { Toaster } from "sonner";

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
  title: "Fremo Health",
  description: "Log what you eat, see where the day stands",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fremo Health",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fbfbf8",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full antialiased",
        archivo.variable,
        instrumentSans.variable,
        jetbrainsMono.variable
      )}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster
          position="bottom-center"
          offset={32}
          mobileOffset={{ bottom: 96, left: 14, right: 14 }}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "bg-foreground text-background flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold shadow-[3px_3px_0_var(--brand)] md:w-[356px]",
              actionButton: "ml-auto font-bold underline",
            },
          }}
        />
      </body>
    </html>
  );
}
