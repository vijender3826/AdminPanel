"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import SidebarMobile from "./SidebarMobile";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { RiArrowDropDownLine } from "react-icons/ri";
import React, { useEffect, useMemo, useState } from "react";
import { combineParentTabs, flattenTabs, tabs } from "@/data/tabs";

const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { token, user } = useAuth();
  const [hasMounted, setHasMounted] = useState(false);
  const [list, showList] = useState<{ tab: string; list: any[] }>({
    tab: "",
    list: [],
  });

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const filteredTabs = useMemo(() => {
    const flattened = flattenTabs(tabs);
    const userPermissions = user?.role?.permissions;

    const permissionFiltered =
      userPermissions && userPermissions.length > 0
        ? flattened.filter((tab) =>
            userPermissions.some(
              (permission: any) =>
                permission?.module === tab.permission &&
                permission?.access?.read
            )
          )
        : flattened;

    return combineParentTabs(permissionFiltered);
  }, [user?.role?.permissions]);

  const initialExpanded = useMemo(() => {
    if (!pathname) return { tab: "", list: [] };
    for (const parent of filteredTabs) {
      if (!parent?.tabs?.length) continue;
      const match = parent.tabs.find((child: any) => child?.href === pathname);
      if (match) return { tab: parent.permission, list: parent.tabs };
    }
    return { tab: "", list: [] };
  }, [filteredTabs, pathname]);

  useEffect(() => {
    if (!list.tab && initialExpanded.tab) showList(initialExpanded);
  }, [initialExpanded, list.tab]);

  if (!hasMounted || !token) return null;

  return (
    <>
      <SidebarMobile filteredTabs={filteredTabs} />
      <div
        className={`hidden lg:block fixed w-[17.1%] text-white bg-primary h-full overflow-y-scroll no-scrollbar`}
      >
        <div className="flex justify-center bg-whiteBg border-r-2 border-primary z-10 w-full items-center sticky top-0">
          <Image
            priority
            alt="Icon"
            width={200}
            unoptimized
            height={100}
            className="w-16"
            src={"/assets/logo/logo.png"}
          />
        </div>
        <nav className="flex flex-col gap-1 mt-4 mb-40">
          {filteredTabs.map((tab: any, index: number) => {
            const Icon = tab.icon;
            return (
              <React.Fragment key={index}>
                <motion.div
                  initial={{ x: -200 }}
                  animate={{ x: 0 }}
                  transition={{
                    delay: index * 0.05,
                    duration: 0.3,
                    type: "spring",
                  }}
                >
                  <Link
                    href={tab?.href}
                    aria-label={tab?.label}
                    onClick={() => {
                      if (
                        list?.list.length > 0 &&
                        list?.tab === tab?.permission
                      ) {
                        return showList({ tab: "", list: [] });
                      }
                      if (tab?.tabs && tab?.tabs.length > 0) {
                        showList({ tab: tab?.permission, list: tab?.tabs });
                      }
                    }}
                    className={`py-2 pl-2 mr-auto w-[90%] mx-auto rounded-lg text-sm pr-2 cursor-pointer transition flex justify-between gap-2 items-center border-primary hover:bg-infobg hover:text-iconBlack ${
                      pathname === tab?.href
                        ? "bg-infobg text-iconBlack font-semibold"
                        : "text-white"
                    }`}
                  >
                    <span className="flex gap-2 text-xs items-center">
                      <Icon size={16} /> {tab?.label}
                    </span>
                    {tab?.tabs?.length > 0 && <RiArrowDropDownLine size={18} />}
                  </Link>
                </motion.div>
                {list?.tab === tab?.permission && (
                  <div
                    onMouseEnter={() =>
                      showList({ tab: tab?.permission, list: tab?.tabs })
                    }
                    className="flex flex-col space-y-1 py-1 w-full bg-secondary"
                  >
                    {list?.list?.map((tabChild: any, index2: number) => {
                      const Icon = tabChild.icon;
                      return (
                        <motion.div
                          key={tabChild?.href ?? index2}
                          initial={{ x: -40, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{
                            delay: index2 * 0.04,
                            duration: 0.25,
                            type: "spring",
                          }}
                        >
                          <Link
                            href={tabChild?.href}
                            aria-label={tabChild?.label}
                            className={`w-[80%] mx-auto rounded-full text-[12px] pl-6 gap-2 py-2 flex items-center hover:bg-white hover:text-primary ${
                              tabChild?.href === pathname
                                ? "bg-infobg text-iconBlack"
                                : "text-white bg-secondary"
                            }`}
                          >
                            <Icon size={14} /> {tabChild?.label}
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </>
  );
};

export default Sidebar;
