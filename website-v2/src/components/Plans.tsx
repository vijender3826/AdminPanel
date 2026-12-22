import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../content";
import { Arrow } from "./Icons";
import { Mascot } from "./Mascot";

interface Plan {
  id: string;
  name: string;
  tier?: string;
  note?: string;
  price: number;
  currency: string;
  cycle: string;
  features: string[];
}

const CYCLES: Record<string, string> = { monthly: "month", quarterly: "3 months", yearly: "year" };

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function parsePlan(raw: Record<string, unknown>): Plan[] {
  const { id, name, price } = raw;
  if (typeof id !== "string" || typeof name !== "string" || typeof price !== "number") return [];
  const text = typeof raw.description === "string" ? raw.description.trim() : "";
  const listed = Array.isArray(raw.features) ? raw.features.filter((f): f is string => typeof f === "string") : [];
  // Admins write a plan's features in its description, separated by "•".
  const fromText = text.includes("•") ? text.split("•").map(part => part.trim()).filter(Boolean) : [];
  return [{
    id, name, price,
    tier: typeof raw.tier === "string" ? raw.tier : undefined,
    note: fromText.length ? undefined : text,
    currency: typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : "INR",
    cycle: CYCLES[String(raw.billingCycle)] ?? "month",
    features: listed.length ? listed : fromText,
  }];
}

async function loadPlans(signal: AbortSignal) {
  const response = await fetch(`${API_URL}/api/web/plans`, { signal, referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error("Plans unavailable");
  const json = await response.json();
  if (json?.success !== true || !Array.isArray(json.data)) throw new Error("Plans unavailable");
  return (json.data as Record<string, unknown>[]).flatMap(parsePlan);
}

/** Plans the admin has switched on. With `optional`, the section stays hidden until there is one to show. */
export function Plans({ optional = false }: { optional?: boolean }) {
  const [attempt, retry] = useState(0);
  const [plans, setPlans] = useState<Plan[] | "failed" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 8000);
    loadPlans(controller.signal)
      .then(result => { if (active) setPlans(result); })
      .catch(() => { if (active) setPlans("failed"); })
      .finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, [attempt]);

  const list = Array.isArray(plans) ? plans : [];
  if (optional && !list.length) return null;
  return (
    <section className="section plans" id="plans" aria-labelledby="plans-title">
      <div className="wrap">
        <div className="section-head">
          <p className="label eyebrow">Plans</p>
          <h2 className="h2" id="plans-title">Pick a plan for your work.</h2>
          <p className="lead muted" role="status">
            {!plans ? "Loading plans…"
              : plans === "failed" ? "Plans can’t be loaded right now. You can see them in the app."
              : !list.length ? "There are no plans to show right now. Check the app for what’s available."
              : "Subscribe in the app. The price and billing period are shown again before you pay."}
          </p>
          {plans === "failed" && (
            <button className="btn btn-ghost plans-retry" onClick={() => { setPlans(null); retry(n => n + 1); }}>Try again</button>
          )}
        </div>
        {!!list.length && <Mascot pose="point" />}
        {!!list.length && (
          <ul className="plan-grid">
            {list.map(plan => (
              <li key={plan.id} className={plan.tier === "premium" ? "plan is-pro" : "plan"}>
                <h3 className="h3">{plan.name}</h3>
                <p className="plan-price">
                  <strong>{money(plan.price, plan.currency)}</strong>
                  {plan.price > 0 && <span> / {plan.cycle}</span>}
                </p>
                <p className="plan-note muted">
                  {plan.price === 0 ? "No payment needed"
                    : plan.cycle === "year" ? `About ${money(Math.round(plan.price / 12), plan.currency)} a month`
                    : `Billed every ${plan.cycle}`}
                </p>
                {plan.note && <p className="muted">{plan.note}</p>}
                {!!plan.features.length && (
                  <ul className="plan-features">
                    {plan.features.map(feature => (
                      <li key={feature}>
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>{feature}
                      </li>
                    ))}
                  </ul>
                )}
                <Link className="btn plan-cta" to="/download" aria-label={`Get the app for ${plan.name}`}>Get the app <Arrow /></Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
