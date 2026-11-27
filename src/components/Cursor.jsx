import "./Cursor.css";

// An agent's cursor: a pointer plus a name tag that says what the agent is doing.
// The page moves it by calling placeCursor() (no React re-render per frame).
export default function Cursor({ color = "violet", name, label = "", ref, className = "", style }) {
  return (
    <div className={`cur cur--${color} ${className}`} ref={ref} style={style} aria-hidden="true">
      <svg className="cur__ptr" width="20" height="24" viewBox="0 0 20 24" fill="none">
        <path d="M2 1.6v17.2l4.6-4.3 3.1 7.3 3.2-1.4-3.1-7.1h6.4L2 1.6Z" fill="currentColor" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span className="cur__tag">
        <b>{name}</b>
        <i>{label}</i>
      </span>
    </div>
  );
}
