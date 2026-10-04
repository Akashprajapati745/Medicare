import { useEffect } from "react";
import { createPortal } from "react-dom";

export default function Modal({ open, onClose, children, wide = false, label }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmModal({ open, onClose, onConfirm, icon: Icon, tone = "red", title, message, warning, confirmText = "Confirm", confirmClass = "btn-danger", busy = false }) {
  return (
    <Modal open={open} onClose={busy ? undefined : onClose} label={title}>
      {Icon && (
        <div className={`icon-box lg ${tone}`}>
          <Icon />
        </div>
      )}
      <h2>{title}</h2>
      <p>{message}</p>
      {warning && <p style={{ color: "var(--danger)", fontWeight: 600, fontSize: ".9rem" }}>{warning}</p>}
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className={`btn ${confirmClass}`} onClick={onConfirm} disabled={busy}>
          {busy ? "Please wait…" : confirmText}
        </button>
      </div>
    </Modal>
  );
}
