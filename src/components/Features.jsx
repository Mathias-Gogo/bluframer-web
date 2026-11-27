import { useRef } from "react";
import Cursor from "./Cursor";
import { useScene, useGlide } from "../lib/useScene";
import { logoOnDark } from "../images";
import { heroCards } from "../content";
import "./Features.css";

// pictures for the little app windows
const PICS = heroCards.filter((c) => c.src).map((c) => c.src);

// How long each scene is shown (ms). The line under each scene follows along.
const CLIENT = [1800, 1500, 1900, 2500, 2800, 2300, 2600];
const CLIENT_CAP = [
  "A restricted link asks for an email first.", "Only emails you approved get through.", "And a six-digit code, sent to that email.",
  "Pictures open full quality, with the Asha watermark on them.", "Saving is switched off until you approve.",
  "The client can ask you for the full files.", "Then they wait for your answer.",
];
const CLIENT_AT = [".sc-input", ".sc-continue", ".sc-code", ".sc-photo", ".sc-gotit", ".sc-send", null];

const INBOX = [1900, 2300, 1700, 1900, 3400];
const INBOX_CAP = [
  "Nothing waiting yet.", "A client asks for the full files, and it lands here.", "You look it over and press Approve.",
  "One more check before anything unlocks.", "Unlocked. The client gets an email and can download.",
];
const INBOX_AT = [null, ".sc-row", ".sc-approve", ".sc-confirm", ".sc-done"];


const BATCH = [1800, 1700, 2500, 3000];
const BATCH_CAP = ["Drop in a whole shoot.", "Press Run Asha once.", "Agents grade pictures side by side.", "Every picture graded. Fine-tune any of them."];

const DESK = [2000, 2000, 2400, 2800];
const DESK_CAP = ["Every project sits on your desk.", "Drop pictures anywhere to start a new one.", "New projects start locked.", "Locked or unlocked, at a glance."];

/* ---------- batch editing ---------- */
function BatchScene() {
  const [box, step] = useScene(BATCH, 3);
  const asha = useRef(null), a2 = useRef(null), a3 = useRef(null);
  useGlide(box, asha, [null, ".sc-run", '.bt[data-i="1"]', null][step]);
  useGlide(box, a2, [null, null, '.bt[data-i="3"]', null][step]);
  useGlide(box, a3, [null, null, '.bt[data-i="5"]', null][step]);
  const grade = (i) => (step === 3 ? 1 : step === 2 ? (i % 2 === 0 ? 1 : 0.55) : 0);
  const n = step === 3 ? 6 : step === 2 ? 3 : 0;
  return (
    <>
      <figure className="sc" ref={box} aria-label="Animation: Asha and two other agents grade six pictures at the same time.">
        <div className="sc__bar"><i /><i /><i /><span>app.asha.com.ng/editor</span></div>
        <div className="sc__body sc-batch" aria-hidden="true">
          <div className="sc-batch__top">
            <b>{step >= 2 ? `${n} of 6 graded` : "6 pictures"}</b>
            <span className={"sc-run" + (step === 1 ? " is-press" : "")}>{step === 3 ? "Run auto again" : "Run Asha"}</span>
          </div>
          <div className="sc-batch__grid">
            {PICS.slice(0, 6).map((src, i) => (
              <div className={"bt" + (grade(i) >= 1 ? " is-done" : "")} data-i={i} key={i} style={{ "--g": grade(i) }}>
                <img src={src} alt="" draggable={false} />
                <svg viewBox="0 0 16 16"><path d="m4 8.4 2.6 2.6L12 5.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            ))}
          </div>
          {step === 1 && <span className="sc-pill"><u />Asha is looking at your pictures</span>}
        </div>
        <Cursor ref={asha} className="cur--glide" name="Asha" color="violet" />
        <Cursor ref={a2} className="cur--glide" name="Agent 2" color="blue" />
        <Cursor ref={a3} className="cur--glide" name="Agent 3" color="orange" />
      </figure>
      <p key={step} className="sc__cap">{BATCH_CAP[step]}</p>
    </>
  );
}

/* ---------- the desk ---------- */
const PRINTS = [
  { t: "Harbor wedding", lock: true, src: PICS[0], tilt: -1.6 },
  { t: "Studio portraits", lock: false, src: PICS[4], tilt: 1.2 },
  { t: "Brand shoot", lock: true, src: PICS[6], tilt: -0.8 },
];
function DeskScene() {
  const [box, step] = useScene(DESK, 3);
  const cur = useRef(null);
  useGlide(box, cur, [null, ".dk-drop", ".dk-new", ".dk-new .dk-badge"][step]);
  const list = step >= 2 ? [{ t: "Lagos engagement", lock: true, src: PICS[2], tilt: 1.4, fresh: true }, ...PRINTS.slice(0, 2)] : PRINTS;
  return (
    <>
      <figure className="sc" ref={box} aria-label="Animation: the desk shows each project as a print. Pictures are dropped in to start a new project, which starts locked.">
        <div className="sc__bar"><i /><i /><i /><span>app.asha.com.ng/desk</span></div>
        <div className="sc__body sc-desk" aria-hidden="true">
          <div className="sc-desk__head">
            <div><h3>Tobi&rsquo;s desk</h3><p>Everything you&rsquo;ve shared, and who can see it.</p></div>
            <span className="sc-btn">New project</span>
          </div>
          <div className="sc-desk__grid">
            {list.map((p) => (
              <article className={"dk-print" + (p.fresh ? " dk-new" : "")} key={p.t} style={{ "--tilt": `${p.tilt}deg` }}>
                <div className="dk-photo"><img src={p.src} alt="" draggable={false} /></div>
                <h4>{p.t}</h4>
                <span className={"dk-badge" + (p.lock ? " is-locked" : " is-open") + (step === 3 ? " is-pulse" : "")}>{p.lock ? "Locked project" : "Unlocked project"}</span>
              </article>
            ))}
          </div>
          {step === 1 && (
            <div className="sc-dialog dk-drop">
              <section><h4>Drop to start a new project</h4><p>Let go anywhere on the page</p></section>
            </div>
          )}
        </div>
        <Cursor ref={cur} className="cur--glide" name="Tobi" color="violet" />
      </figure>
      <p key={step} className="sc__cap">{DESK_CAP[step]}</p>
    </>
  );
}

const Lock = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);

function Mark() {
  return <span className="sc-mark">Secured by <img src={logoOnDark} alt="" /></span>;
}

function ClientScene() {
  const [box, step] = useScene(CLIENT, 4);
  const cur = useRef(null);
  useGlide(box, cur, CLIENT_AT[step]);
  const photos = [PICS[1], PICS[3], PICS[5]];
  const gate = step <= 2;
  return (
    <>
      <figure className="sc" ref={box} aria-label="Animation: a client opens a locked project, sees watermarked pictures, cannot download, and asks for the full files.">
      <div className="sc__bar"><i /><i /><i /><span>app.asha.com.ng/tobi/harbor-wedding</span></div>
      <div className="sc__body" aria-hidden="true">
        {gate ? (
          <div className="sc-gate">
            <span className="sc-lock"><Lock /></span>
            <h3>Restricted project</h3>
            {step < 2 ? (
              <>
                <p>Enter your email to open these files.</p>
                <div className="sc-form">
                  <span className={"sc-input" + (step === 1 ? " is-filled" : "")}>{step === 1 ? "ada@studio.ng" : "you@example.com"}</span>
                  <span className={"sc-continue" + (step === 1 ? " is-press" : "")}>Continue</span>
                </div>
              </>
            ) : (
              <>
                <p>If this email is approved, a six-digit code has been sent. It expires in 10 minutes.</p>
                <div className="sc-code">{[4, 8, 1, 9, 0, 2].map((d, i) => <b key={i} style={{ "--i": i }}>{d}</b>)}</div>
              </>
            )}
          </div>
        ) : (
          <div className="sc-gal">
            <div className="sc-gal__head"><h3>Harbor wedding</h3><small>Secured by <img src={logoOnDark} alt="" /></small></div>
            <div className="sc-note">
              <span><b>Locked preview.</b> Pictures are watermarked.</span>
              {step < 5 && <span className="sc-btn">Request full files</span>}
              {step === 5 && <span className="sc-ask"><i>Your name</i><i>Your email</i><span className="sc-send">Send request</span></span>}
              {step === 6 && <b className="sc-sent">Request sent. We&rsquo;ll email you when Tobi approves it.</b>}
            </div>
            <div className="sc-grid">
              {photos.map((src, i) => (
                <div className={"sc-ph" + (i === 0 ? " sc-photo" : "")} key={i}><img src={src} alt="" draggable={false} /><Mark /></div>
              ))}
            </div>
            {step === 4 && (
              <div className="sc-dialog">
                <section>
                  <h4>Download is disabled</h4>
                  <p>Pictures can be downloaded after payment is made and the client approves.</p>
                  <span className="sc-gotit">Got it</span>
                </section>
              </div>
            )}
          </div>
        )}
      </div>
      <Cursor ref={cur} className="cur--glide" name="Client" color="blue" />
      </figure>
      <p key={step} className="sc__cap">{CLIENT_CAP[step]}</p>
    </>
  );
}

function InboxScene() {
  const [box, step] = useScene(INBOX, 4);
  const cur = useRef(null);
  useGlide(box, cur, INBOX_AT[step]);
  const done = step === 4;
  return (
    <>
      <figure className="sc" ref={box} aria-label="Animation: a client's request arrives in the Inbox, the photographer approves it, and the project unlocks.">
      <div className="sc__bar"><i /><i /><i /><span>app.asha.com.ng/inbox</span></div>
      <div className="sc__body sc-inbox" aria-hidden="true">
        <h3>Inbox</h3>
        <p className="sc-sub">Clients asking for the full files. Approving unlocks the project for everyone with the link.</p>
        <div className="sc-tabs">
          <span className={done ? "" : "on"}>Pending requests <b>{step >= 1 && !done ? 1 : 0}</b></span>
          <span className={done ? "on" : ""}>Successful <b>{done ? 1 : 0}</b></span>
        </div>
        {step === 0 && <div className="sc-empty"><h4>All caught up</h4><p>Requests appear here when a client asks you to unlock a project.</p></div>}
        {step >= 1 && (
          <div className="sc-row">
            <div><b>Harbor wedding</b><small>Ada Obi &middot; ada@studio.ng</small><small>{done ? "Approved just now" : "Asked just now"}</small></div>
            <div className="sc-acts">
              <span className="sc-view">View project</span>
              {!done && <span className={"sc-approve" + (step >= 3 ? " is-busy" : "") + (step === 2 ? " is-press" : "")}>{step === 3 ? "Approving…" : "Approve"}</span>}
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="sc-dialog">
            <section>
              <h4>Approve and unlock?</h4>
              <p>&ldquo;Harbor wedding&rdquo; will be unlocked for everyone with the link, and Ada will be emailed.</p>
              <span className="sc-dialog__acts"><i>Cancel</i><span className="sc-confirm">Approve</span></span>
            </section>
          </div>
        )}
        {done && <div className="sc-toast sc-done"><b>Unlocked.</b> Ada has been emailed and can download everything.</div>}
      </div>
      <Cursor ref={cur} className="cur--glide" name="You" color="violet" />
      </figure>
      <p key={step} className="sc__cap">{INBOX_CAP[step]}</p>
    </>
  );
}


function Card({ kind, title, text, children }) {
  return (
    <article className="fcard">
      <div className="fcard__vis">{children}</div>
      <div className="fcard__txt">
        <small>{kind}</small>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </article>
  );
}

export default function Features() {
  return (
    <section className="fs" id="features">
      <header className="fs__head">
        <h2>Everything after the shoot.</h2>
        <p>Edit in batches, keep every project on your desk, and hand over the files only when you have been paid.</p>
      </header>

      <div className="fs__grid">
        <Card kind="Batch editing" title="Grade a whole shoot in one tap." text="Drop in dozens of RAW pictures. Asha and her agents grade every one of them at the same time, then you fine-tune any picture to your taste.">
          <BatchScene />
        </Card>
        <Card kind="Your desk" title="Every project, laid out in one place." text="Projects sit on your desk like prints. See at a glance which are locked and which are unlocked, and start a new one by dropping pictures anywhere.">
          <DeskScene />
        </Card>
        <Card kind="Protected delivery" title="Clients see everything. They take nothing." text="Share one link to the full-quality gallery. Pictures are watermarked, saving is switched off, and only the emails you approve get in.">
          <ClientScene />
        </Card>
        <Card kind="Inbox" title="Approve when you’re paid." text="Clients ask for the full files from the gallery. The request lands in your Inbox, and one click unlocks everything for them.">
          <InboxScene />
        </Card>
      </div>
    </section>
  );
}
