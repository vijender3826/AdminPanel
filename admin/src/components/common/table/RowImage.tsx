"use client";

import { useState } from "react";
import { getFileCategory } from "@/hooks/general";

const PLACEHOLDER = "/assets/bg/placeholder.avif";

/** A stored photo link that can be shown. Links without a file extension are allowed; other file types are not. */
const usableSrc = (value: unknown) => {
  const src = typeof value === "string" ? value.trim() : "";
  if (!/^(https?:\/\/|\/)/i.test(src)) return "";
  return ["image", "other"].includes(getFileCategory(src)) ? src : "";
};

/** Row thumbnail; shows the placeholder when there is no photo or the link is broken. */
const RowImage = ({ src }: { src?: unknown }) => {
  const url = usableSrc(src);
  const [failedUrl, setFailedUrl] = useState("");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      width={36}
      height={36}
      loading="lazy"
      src={url && url !== failedUrl ? url : PLACEHOLDER}
      onError={() => setFailedUrl(url)}
      className="aspect-square w-9 shrink-0 rounded-xl border border-line object-cover"
    />
  );
};

export default RowImage;
