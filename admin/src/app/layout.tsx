import "./globals.css";
import type { Metadata, Viewport } from "next";

import Navbar from "@/components/Navbar";
import { Lato } from "next/font/google";
import Sidebar from "@/components/common/Sidebar";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider, themeInitScript } from "@/context/ThemeContext";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css"; // Import Toastify styles

const TITLE = "Collab Skool Admin | Creator & Brand Collaboration Console";
const DESCRIPTION =
  "Collab Skool admin console: manage creators, brands, videographers, campaigns, shoutouts, payouts and notifications in one place.";
const OG_IMAGE = "/assets/logo/og-image.png";

// Absolute URLs for social previews come from the env (no hard-coded server URLs).
const siteUrl = process.env.NEXT_PUBLIC_ADMIN_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: TITLE, template: "%s | Collab Skool Admin" },
  description: DESCRIPTION,
  applicationName: "Collab Skool Admin",
  keywords: [
    "Collab Skool",
    "influencer marketing",
    "creator collaborations",
    "brand campaigns",
    "admin console",
  ],
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }, { url: "/favicon.ico" }],
    apple: "/apple-icon.png",
    shortcut: "/favicon.ico",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "Collab Skool",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Collab Skool" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1018" },
  ],
};

const lato = Lato({
  subsets: ["latin"],
  weight: ["100", "300", "400", "700", "900"],
  variable: "--font-lato",
  style: ["normal", "italic"],
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${lato.className} relative antialiased bg-app text-content`}>
        {/* Apply the saved light/dark theme before first paint. Inline at the top of <body>, not in a
            hand-written <head>: that <head> collided with Next's streamed metadata (hydration error #418). */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} suppressHydrationWarning />
        <ThemeProvider>
          <AuthProvider>
            <div className="flex">
              <Sidebar />
              <div className="flex-1 min-w-0">
                <Navbar />
                <main>{children}</main>
                <div id="modal-root"></div>
                <ToastContainer
                  rtl={false}
                  autoClose={2500}
                  newestOnTop={true}
                  position="top-right"
                  hideProgressBar={false}
                />
              </div>
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
