import React, { useEffect } from "react";

const DarkLightToggle = () => {
  const isDarkMode = true;
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDarkMode]);
  return <></>;
};

export default DarkLightToggle;
