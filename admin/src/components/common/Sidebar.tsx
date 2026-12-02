"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { FiChevronDown, FiSearch, FiX } from "react-icons/fi";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { combineParentTabs, flattenTabs, tabs } from "@/data/tabs";

/** Fired by the Navbar hamburger to open the sidebar drawer on small screens. */
export const SIDEBAR_TOGGLE_EVENT = "cs:toggle-sidebar";

type Tab = {
  id: number;
  icon: any;
  href: string;
  label: string;
  permission: string;
  tabs?: Tab[];
};

const isActiveHref = (pathname: string, href?: string) =>
  !!href && (pathname === href || pathname.startsWith(`${href}/`));

/**
 * Sidebar navigation.
 * Fixes the old dropdown bug: groups used a <Link href=""> and an effect that re-opened the
 * active group as soon as it was closed, so groups could not be toggled reliably. Groups are
 * now buttons with their own open/closed state; the active page's group opens on navigation.
 */
const Sidebar: React.FC = () => {
  const pathname = usePathname() || "";
  const { token, user } = useAuth();
  const [hasMounted, setHasMounted] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setHasMounted(true), []);

  useEffect(() => {
    const toggle = () => setMobileOpen((v) => !v);
    window.addEventListener(SIDEBAR_TOGGLE_EVENT, toggle);
    return () => window.removeEventListener(SIDEBAR_TOGGLE_EVENT, toggle);
  }, []);

  // Close the drawer after navigating.
  useEffect(() => setMobileOpen(false), [pathname]);

  const filteredTabs: Tab[] = useMemo(() => {
    const flattened = flattenTabs(tabs as any);
    const userPermissions = user?.role?.permissions;
    const permissionFiltered =
      userPermissions && userPermissions.length > 0
        ? flattened.filter((tab) =>
            userPermissions.some(
              (permission: any) =>
                permission?.module === tab.permission && permission?.access?.read,
            ),
          )
        : flattened;
    return combineParentTabs(permissionFiltered) as Tab[];
  }, [user?.role?.permissions]);

  // Open the group that contains the current page whenever the page changes.
  useEffect(() => {
    const activeGroup = filteredTabs.find((g) =>
      g.tabs?.some((child) => isActiveHref(pathname, child.href)),
    );
    if (activeGroup) {
      setOpenGroups((prev) => {
        if (prev.has(activeGroup.label)) return prev;
        const next = new Set(prev);
        next.add(activeGroup.label);
        return next;
      });
    }
  }, [pathname, filteredTabs]);

  const toggleGroup = useCallback((label: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }, []);

  const q = query.trim().toLowerCase();
  const visibleTabs = useMemo(() => {
    if (!q) return filteredTabs;
    return filteredTabs
      .map((group) => {
        if (!group.tabs?.length) return group.label.toLowerCase().includes(q) ? group : null;
        const groupMatch = group.label.toLowerCase().includes(q);
        const children = groupMatch
          ? group.tabs
          : group.tabs.filter((c) => c.label.toLowerCase().includes(q));
        return children.length ? { ...group, tabs: children } : null;
      })
      .filter(Boolean) as Tab[];
  }, [filteredTabs, q]);

  if (!hasMounted || !token) return null;

  const nav = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-text">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <div className="relative h-11 w-11 shrink-0 rounded-2xl bg-gradient-to-br from-teal-400/20 to-cyan-500/10 p-1 ring-1 ring-teal-300/20">
          <Image
            priority
            unoptimized
            width={44}
            height={44}
            alt="Collab Skool"
            className="h-full w-full object-contain drop-shadow-[0_0_10px_rgba(45,212,191,0.45)]"
            src="/assets/logo/logo-mark.png"
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-black tracking-wide text-white">
            Collab<span className="bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">Skool</span>
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-300/70">
            Admin Console
          </p>
        </div>
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-1.5 text-sidebar-text hover:bg-white/5 lg:hidden"
        >
          <FiX size={18} />
        </button>
      </div>

      {/* Menu search */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.04] px-3 py-2 focus-within:border-teal-400/40">
          <FiSearch size={14} className="text-sidebar-text/70" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu…"
            className="w-full !bg-transparent !border-0 p-0 text-xs !text-white placeholder:text-sidebar-text/60 outline-none"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto no-scrollbar px-3 pb-10">
        <ul className="space-y-0.5">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const hasChildren = !!tab.tabs?.length;
            const groupActive = hasChildren
              ? tab.tabs!.some((c) => isActiveHref(pathname, c.href))
              : isActiveHref(pathname, tab.href) || pathname === tab.href;
            const open = hasChildren && (!!q || openGroups.has(tab.label));

            if (!hasChildren) {
              return (
                <li key={tab.label}>
                  <Link
                    href={tab.href || "/dashboard"}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                      pathname === tab.href
                        ? "bg-sidebar-active text-white shadow-[inset_3px_0_0_0_#2dd4bf]"
                        : "hover:bg-white/[0.04] hover:text-white"
                    }`}
                  >
                    <Icon size={16} className={pathname === tab.href ? "text-teal-300" : "opacity-80"} />
                    <span className="truncate">{tab.label}</span>
                  </Link>
                </li>
              );
            }

            return (
              <li key={tab.label}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggleGroup(tab.label)}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                    groupActive ? "text-white" : "hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <Icon size={16} className={groupActive ? "text-teal-300" : "opacity-80"} />
                  <span className="flex-1 truncate">{tab.label}</span>
                  <FiChevronDown
                    size={15}
                    className={`shrink-0 opacity-70 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <ul className="overflow-hidden">
                    <div className="ml-[1.35rem] mt-0.5 mb-1 space-y-0.5 border-l border-white/10 pl-3">
                      {tab.tabs!.map((child) => {
                        const ChildIcon = child.icon;
                        const active = isActiveHref(pathname, child.href);
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition ${
                                active
                                  ? "bg-sidebar-active font-semibold text-teal-200"
                                  : "text-sidebar-text/90 hover:bg-white/[0.04] hover:text-white"
                              }`}
                            >
                              <ChildIcon size={13} className={active ? "text-teal-300" : "opacity-70"} />
                              <span className="truncate">{child.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </div>
                  </ul>
                </div>
              </li>
            );
          })}
          {visibleTabs.length === 0 && (
            <li className="px-3 py-6 text-center text-xs text-sidebar-text/70">No menu matches “{query}”.</li>
          )}
        </ul>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/5 lg:block">
        {nav}
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm transition-opacity lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-[100] w-72 max-w-[85vw] transition-transform duration-300 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {nav}
      </aside>
    </>
  );
};

export default Sidebar;
