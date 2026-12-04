"use client";

import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { FiMenu } from "react-icons/fi";
import { includes } from "@/hooks/polyfills";
import { usePathname } from "next/navigation";
import { useAuth } from "../context/AuthContext";

import Profile from "./Profile";
import Notification from "./Notification";
import { flattenTabs, tabs } from "@/data/tabs";
import DarkLightToggle from "./DarkLightToggle";
import FullScreenButton from "./FullScreenButton";
import { SIDEBAR_TOGGLE_EVENT } from "./common/Sidebar";

const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { token } = useAuth();
  const [stateReady, setStateReady] = useState(false);
  const [currentDate, setCurrentDate] = useState<string>("");

  useEffect(() => {
    const list = ["/auth/login", "/login", "/auth", "/no-access", "/"];
    if (!includes(list, pathname)) localStorage.setItem("pathname", pathname);
    else localStorage.removeItem("pathname");
  }, [pathname]);

  useEffect(() => {
    setStateReady(true);
    setCurrentDate(dayjs().format("ddd, D MMM YYYY · h:mm A")); // client only
  }, []);

  const flat = flattenTabs(tabs as any) as any[];
  const currentTab = flat.find((tab) => tab.href === pathname);
  const pageTitle = currentTab?.pageTitle || "Dashboard";
  const section = (currentTab as any)?.parent as string | undefined;

  const hour = dayjs().hour();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  if (!stateReady || !token) return null;

  return (
    <nav className="fixed top-0 right-0 left-0 lg:left-64 z-30 border-b border-line bg-surface/80 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => window.dispatchEvent(new Event(SIDEBAR_TOGGLE_EVENT))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-2 text-content lg:hidden"
          >
            <FiMenu size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-soft">
              {section ? <span className="truncate">{section}</span> : <span>{greeting}</span>}
            </div>
            <h1 className="heading truncate text-base font-extrabold md:text-lg">{pageTitle}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentDate && (
            <span className="mr-1 hidden text-xs text-soft xl:block">{currentDate}</span>
          )}
          <Notification />
          <DarkLightToggle />
          <div className="hidden md:block">
            <FullScreenButton />
          </div>
          <Profile />
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
