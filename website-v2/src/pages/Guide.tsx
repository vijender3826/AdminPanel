import { GuideCover } from "../components/GuideCover";
import { Link, useParams } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { GUIDES } from "../guides";
import { DownloadBand } from "./Home";
import NotFound from "./NotFound";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Guide() {
  const { slug } = useParams();
  const guide = GUIDES.find(g => g.slug === slug);
  if (!guide) return <NotFound />;
  return (
    <>
      <section className="page-hero dark glow guide-hero">
        <div className="wrap guide-width">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> <span aria-hidden="true">/</span> <Link to="/blog">Guides</Link></nav>
          <h1 className="display page-title">{guide.title}</h1>
          <p className="lead page-lead">{guide.intro}</p>
          <p className="label muted">By CollabSkool · <time dateTime={guide.updated}>{day(guide.updated)}</time> · {guide.minutes} min read</p>
          <GuideCover guide={guide} hero />
        </div>
      </section>
      <section className="section guide-body">
        <div className="wrap guide-width">
          {guide.sections.map(s => (
            <div className="guide-part" key={s.heading}>
              <h2 className="h3">{s.heading}</h2>
              {s.text?.map(t => <p key={t}>{t}</p>)}
              {s.list && <ul>{s.list.map(l => <li key={l}>{l}</li>)}</ul>}
            </div>
          ))}
          {guide.source && <p className="muted guide-source">Source: <a href={guide.source.url} target="_blank" rel="noopener">{guide.source.label}</a></p>}
          <Link className="btn btn-accent" to={guide.next.to}>{guide.next.label} <Arrow /></Link>
        </div>
      </section>
      <section className="section dark">
        <div className="wrap">
          <h2 className="h2">Keep reading.</h2>
          <GuideList skip={guide.slug} />
        </div>
      </section>
      <DownloadBand />
    </>
  );
}

export function GuideList({ skip }: { skip?: string }) {
  return (
    <ul className="guide-cards">
      {GUIDES.filter(g => g.slug !== skip).map(g => (
        <li key={g.slug}>
          <Link to={`/blog/${g.slug}`}>
            <GuideCover guide={g} />
            <strong className="h3">{g.title}</strong>
            <span className="muted">{g.description}</span>
            <span className="label">{g.minutes} min read <Arrow /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
