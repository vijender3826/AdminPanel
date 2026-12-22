import { useState, type FormEvent } from "react";
import { Arrow } from "../components/Icons";
import { Mascot } from "../components/Mascot";
import { Showcase } from "../components/Showcase";
import { API_URL, CONTACT_EMAIL, INSTAGRAM_URL } from "../content";
import { usePageTitle } from "./usePageTitle";

type Status = { kind: "idle" | "sending" | "ok" | "error"; text?: string };
type Errors = Partial<Record<"name" | "email" | "phone" | "message", string>>;

function validate(v: Record<string, string>): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Please enter a valid email.";
  if (!/^[6-9]\d{9}$/.test(v.phone.replace(/\D/g, "").slice(-10))) e.phone = "Please enter a 10-digit mobile number.";
  if (v.message.trim().length < 10) e.message = "Tell us a little more (at least 10 characters).";
  return e;
}

export default function Contact() {
  usePageTitle("Contact — CollabSkool");
  const [values, setValues] = useState({ name: "", email: "", phone: "", topic: "Brand", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const set = (k: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((s) => ({ ...s, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch(`${API_URL}/api/contact/create`, {
        method: "POST",
        referrerPolicy: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.replace(/\D/g, "").slice(-10),
          message: `[${values.topic}] ${values.message.trim()}`,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus({ kind: "ok", text: "Thanks! We got your message and will get back to you soon." });
      setValues({ name: "", email: "", phone: "", topic: values.topic, message: "" });
    } catch {
      setStatus({ kind: "error", text: `Something went wrong. Please email us at ${CONTACT_EMAIL}.` });
    }
  }

  const field = (k: keyof Errors, label: string, props: Record<string, unknown> = {}) => (
    <label className="field">
      <span className="label">{label}</span>
      <input
        value={values[k]}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `${k}-err` : undefined}
        {...props}
      />
      {errors[k] && (
        <span id={`${k}-err`} className="field-err">
          {errors[k]}
        </span>
      )}
    </label>
  );

  return (
    <>
    <section className="section contact">
      <div className="wrap contact-grid">
        <div>
          <p className="launch-label">✦ Contact CollabSkool</p>
          <h1 className="display contact-title">Let’s talk.</h1>
          <p className="lead muted">
            Planning a campaign or need help with your account? Choose a topic and tell us what you need.
          </p>
          <div className="contact-direct">
            <a href={`mailto:${CONTACT_EMAIL}`} className="h3">
              {CONTACT_EMAIL} <Arrow />
            </a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="h3">
              @collabskool <Arrow />
            </a>
          </div>
          <Mascot pose="envelope" eager />
        </div>

        <form className="form dark" onSubmit={onSubmit} noValidate>
          <p className="label muted">01 / Your message</p>
          <h2 className="h2">What can we help with?</h2>
          <fieldset className="topics">
            <legend className="label">I am a</legend>
            {["Brand", "Influencer", "Videographer", "Other"].map((t) => (
              <label key={t} className={`topic ${values.topic === t ? "is-on" : ""}`}>
                <input type="radio" name="topic" value={t} checked={values.topic === t} onChange={set("topic")} />
                {t}
              </label>
            ))}
          </fieldset>
          {field("name", "Name", { autoComplete: "name" })}
          {field("email", "Email", { type: "email", autoComplete: "email" })}
          {field("phone", "Mobile", { type: "tel", autoComplete: "tel", inputMode: "numeric" })}
          <label className="field">
            <span className="label">Message</span>
            <textarea
              rows={5}
              value={values.message}
              onChange={set("message")}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? "message-err" : undefined}
            />
            {errors.message && (
              <span id="message-err" className="field-err">
                {errors.message}
              </span>
            )}
          </label>
          <button className="btn btn-accent" type="submit" disabled={status.kind === "sending"}>
            {status.kind === "sending" ? "Sending…" : "Send message"} <Arrow />
          </button>
          <p role="status" className={`form-status ${status.kind}`}>
            {status.text}
          </p>
        </form>
      </div>
    </section>
    <Showcase dark roles={["influencers", "brands", "videographers"]} title="Explore profiles." />
    </>
  );
}
