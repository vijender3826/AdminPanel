import { useTheme } from "./ThemeToggle";
import { type Guide } from "../guides";

const poses = {
  portfolio: "phone",
  exchange: "thumbs",
  brief: "laptop",
  camera: "camera",
  disclosure: "megaphone",
} as const;

/** Each illustration is a scalable 1920×1080 scene with a separate transparent WebP. */
export function GuideCover({ guide, hero = false }: { guide: Guide; hero?: boolean }) {
  const lavender = useTheme() === "lavender";
  const { cover } = guide;
  const pose = poses[cover];
  return (
    <span className={`guide-cover cover-${cover}`} aria-hidden="true">
      <img src={`/guides/${cover}.svg`} width={1920} height={1080}
        alt="" loading={hero ? "eager" : "lazy"} decoding="async" />
      <img className="guide-bunny" src={pose === "thumbs" ? (lavender ? "/guides/thumbs-lavender.png" : "/guides/thumbs.webp") : `/mascot/${pose}.webp`}
        width={pose === "thumbs" ? 1070 : 627} height={pose === "thumbs" ? 1470 : 627}
        alt="" loading={hero ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}