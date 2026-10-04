import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

export function FormField({ label, id, error, hint, as = "input", className = "", children, ...props }) {
  const Tag = as;
  const cls = as === "textarea" ? "textarea" : as === "select" ? "select" : "input";
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} className={`${cls} ${error ? "invalid" : ""}`} aria-invalid={!!error} {...props}>
        {children}
      </Tag>
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function PasswordField({ label = "Password", id, error, hint, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw-wrap">
        <input id={id} className={`input ${error ? "invalid" : ""}`} type={show ? "text" : "password"} aria-invalid={!!error} {...props} />
        <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
          {show ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}
