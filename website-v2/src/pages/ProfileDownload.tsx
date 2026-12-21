import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { APP_STORE_URL, appLink } from "../content";
import { isProfileId, isProfileRole } from "../profiles";
import { StoreLinks } from "../components/StoreLinks";
import { usePageTitle } from "./usePageTitle";
import NotFound from "./NotFound";

// The OS handles verified HTTPS links before React loads. A browser reaching
// this page needs a store fallback, including if app links were disabled.
export default function ProfileDownload() {
  const { role, id } = useParams();
  const valid = isProfileRole(role) && isProfileId(id);
  usePageTitle(valid ? "Get CollabSkool" : "Page not found");
  useEffect(() => {
    if (!valid) return;
    if (/android/i.test(navigator.userAgent)) location.replace(appLink("profile_" + role));
    else if (/iphone|ipod/i.test(navigator.userAgent)) location.replace(APP_STORE_URL);
  }, [valid, role]);
  if (!valid) return <NotFound />;
  return (
    <section className="page-hero dark glow notfound">
      <div className="wrap">
        <h1 className="display page-title">Get CollabSkool.</h1>
        <p className="lead page-lead">Open this link on your phone with the app installed to view the {role} profile. After installing, tap the original link again.</p>
        <StoreLinks placement={"profile_" + role} />
      </div>
    </section>
  );
}
