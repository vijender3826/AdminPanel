"use client";

import { Fetch } from "@/hooks/apiUtils";
import { useRouter } from "next/navigation";
import Loader from "@/components/common/Loader";
import React, {
  useState,
  ReactNode,
  useEffect,
  useContext,
  createContext,
} from "react";
import { flattenTabs, tabs } from "@/data/tabs";
import useIsDarkMode from "@/hooks/useIsDarkMode";

interface AuthContextProps {
  user: any;
  logout: () => void;
  isDarkMode: boolean;
  token: string | null;
  login: (token: string, userData: object) => void;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const navigate = useRouter();
  const { isDarkMode } = useIsDarkMode();
  const [loading, setLoading] = useState<boolean>(true);
  const [user, setUser] = useState<object | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    navigate.prefetch("/dashboard");
  }, [navigate]);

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
        return navigate.replace(getPathName ? getPathName : link);
      } else navigate.replace("/no-access");
    } else navigate.replace("/no-access");
  };

  useEffect(() => {
    const fetchUser = async (sharedToken: string) => {
      try {
        const endpoint = "api/admin/current/user";
        const response: { success: boolean; user: any; message: string } =
          await Fetch(endpoint, {}, 5000, true, false);
        if (response?.success && response?.user) {
          setLoading(false);
          setToken(sharedToken);
          setUser(response?.user);
          redirection(response?.user?.role?.permissions);
        } else return navigate.replace("/auth/login");
      } catch (error) {
        setLoading(false);
        console.log(error);
        logout();
      }
    };
    const sharedToken = localStorage.getItem("adminToken");
    if (sharedToken) fetchUser(sharedToken);
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const login = (token: string, userData: any) => {
    setToken(token);
    setUser(userData);
    localStorage.setItem("adminToken", token);
    redirection(userData?.role?.permissions);
  };

  const logout = () => {
    setToken(null);
    setUser({});
    localStorage.clear();
    return navigate.replace("/auth/login");
  };

  return (
    <AuthContext.Provider value={{ user, isDarkMode, token, login, logout }}>
      {loading ? <Loader /> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
