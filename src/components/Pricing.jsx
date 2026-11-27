import { PLANS, APP_URL, naira } from "../content";
import "./Pricing.css";

// The same plans as the app, shown as one ruled table rather than four boxes: the lines between the columns are what
// let you compare them.
export default function Pricing() {
  return (
    <section className="pp" id="pricing">
      <header className="pp__head">
        <h2>Pay monthly. Nothing renews on its own.</h2>
        <p>Pay with a card or a bank transfer through Paystack. Every price is per month, and you can start on Free.</p>
      </header>

      <div className="pp__table">
        {PLANS.map((p) => (
          <article className="pp__col" key={p.id}>
            <h3>{p.label}</h3>
            <p className="pp__price"><b>{naira(p.price)}</b>{p.price > 0 && <small>/month</small>}</p>
            <a className={p.price === 0 ? "btn" : "btn btn--line"} href={APP_URL}>{p.price === 0 ? "Try out Asha" : `Choose ${p.label}`}</a>
            <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}
