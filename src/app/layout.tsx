import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import { GameProvider, ProfileGate } from "@/components/game-provider";
import { PlaySessionProvider } from "@/components/play-session";
import { RegisterServiceWorker } from "@/components/register-sw";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-lexend",
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description: "Clima e points de beach tennis em Santos/SP. Grátis, sem conta.",
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#0A4A8F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${lexend.variable} h-full`}>
      <body className="min-h-dvh bg-areia-50 font-sans text-tinta-900 antialiased">
        <PlaySessionProvider>
          <GameProvider>
            <ProfileGate>{children}</ProfileGate>
          </GameProvider>
        </PlaySessionProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
