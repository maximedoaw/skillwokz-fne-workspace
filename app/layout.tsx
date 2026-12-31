import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import "react-toastify/dist/ReactToastify.css";

import { AssignmentNotificationListener } from "@/components/espace/assignment-notification-listener";
import { NotificationToaster } from "@/components/ui/notification-toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FNE — Plateforme d’accompagnement",
  description:
    "Une plateforme numérique pour accompagner les chercheurs d’emploi, soutenir les conseillers et rapprocher compétences, formations et offres.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <NotificationToaster />
        <AssignmentNotificationListener />
      </body>
    </html>
  );
}
