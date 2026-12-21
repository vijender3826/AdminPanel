import { FAQ } from "../content";
import { Plus } from "./Icons";

export function Faq() {
  return (
    <div className="faq">
      {FAQ.map((f) => (
        <details key={f.q} className="faq-item">
          <summary>
            <span className="h3">{f.q}</span>
            <Plus />
          </summary>
          <p className="lead muted">{f.a} {f.q.includes("delete") && <a href="/delete-account.html">Account deletion steps</a>}</p>
        </details>
      ))}
    </div>
  );
}
