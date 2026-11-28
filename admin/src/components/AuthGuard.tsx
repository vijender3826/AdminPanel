"use client";

import Loader from "./common/Loader";
import { useEffect, useState } from "react";
import { flattenTabs, tabs } from "@/data/tabs";
import { useAuth } from "../context/AuthContext";
import { usePathname, useRouter } from "next/navigation";

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { token, user } = useAuth();
  const [stateReady, setStateReady] = useState(false);

  const redirection = (permissions: any) => {
    const accessTabs = tabs;
    const first =
      permissions.find((item: any) => item?.access?.read)?.module || "";
    if (first) {
      let filteredTabs: any = [];
      const flattend = flattenTabs(accessTabs);
      if (permissions && permissions.length > 0) {
        filteredTabs = flattend.filter((tab) =>
          permissions.some(
            (permission: any) =>
              permission?.module === tab.permission && permission?.access?.read
          )
        );
      }
      const link = filteredTabs.find(
        (item: any) => item.permission === first
      )?.href;
      if (link) {
        const getPathName = localStorage.getItem("pathname");
        return router.replace(getPathName ? getPathName : link);
      } else router.replace("/no-access");
    } else router.replace("/no-access");
  };

  useEffect(() => {
    setStateReady(true);
    if (stateReady && token === null) router.push("/auth/login");
    else if (token && pathname === "/") {
      return redirection(user?.permissions);
    } else return router.push(pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, stateReady]);

  if (
    typeof window !== "undefined" &&
    !token &&
    !localStorage.getItem("adminToken")
  ) {
    return <Loader />; // or show a loading spinner
  }

  return <>{token ? children : <Loader />}</>;
};

export default AuthGuard;
