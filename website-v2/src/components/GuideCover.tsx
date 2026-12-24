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
  const { cover } = guide;
  const pose = poses[cover];
  return (
    <span className={`guide-cover cover-${cover}`} aria-hidden="true">
      <img src={`/guides/${cover}.svg`} width={1920} height={1080}
        alt="" loading={hero ? "eager" : "lazy"} decoding="async" />
      <img className="guide-bunny" src={pose === "thumbs" ? "/guides/thumbs.webp" : `/mascot/${pose}.webp`}
        width={pose === "thumbs" ? 1071 : 627} height={pose === "thumbs" ? 1469 : 627}
        alt="" loading={hero ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}