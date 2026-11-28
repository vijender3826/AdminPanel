import "./globals.css";
import type { Metadata } from "next";

import Navbar from "@/components/Navbar";
import { Lato } from "next/font/google";
import Sidebar from "@/components/common/Sidebar";
import { AuthProvider } from "@/context/AuthContext";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css"; // Import Toastify styles

export const metadata: Metadata = {
  title: "Collab Command | Celebrity & Influencer Brand Control Center",
  description:
    "Admin console for celebrity and influencer brand collaborations. Coordinate campaign approvals, backstage logistics, creator payouts, and compliance checkpoints in one secure control room built for high-velocity drops and VIP brand moments.",
  keywords: [
    "celebrity collaboration platform",
    "influencer brand deals",
    "campaign control center",
    "creator payouts",
    "brand safety approvals",
  ],
  openGraph: {
    title: "Collab Command | Celebrity & Influencer Brand Control Center",
    description:
      "Securely orchestrate VIP campaigns, creator rosters, payouts, and approvals from one console built for fast-moving collabs.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Collab Command | Celebrity & Influencer Brand Control Center",
    description:
      "Securely orchestrate VIP campaigns, creator rosters, payouts, and approvals from one console built for fast-moving collabs.",
  },
};

const lato = Lato({
  subsets: ["latin"], // Specify the subset
  weight: ["100", "300", "400", "700", "900"], // Only supported weights
  variable: "--font-lato", // CSS variable for the font
  style: ["normal", "italic"], // Include both normal and italic styles
  display: "swap", // Use swap for better performance
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${lato.className} relative antialiased`}>
        <AuthProvider>
          <div className="flex">
            <Sidebar />
            <div className="flex-1 w-[82%]">
              <Navbar />
              <main>{children}</main>
              <div id="modal-root"></div>
              <ToastContainer
                rtl={false}
                autoClose={2000}
                newestOnTop={true}
                position="top-right"
                hideProgressBar={false}
              />
            </div>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
