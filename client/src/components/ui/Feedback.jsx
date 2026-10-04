import { FiLoader, FiAlertTriangle, FiRefreshCw } from "react-icons/fi";

export const Spinner = ({ className = "" }) => <FiLoader className={`spin ${className}`} />;

export const PageLoader = () => (
  <div className="page-loader" role="status" aria-label="Loading">
    <Spinner />
  </div>
);

export function SkeletonCards({ count = 3, grid = false }) {
  return (
    <div className={grid ? "med-grid" : "list"} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="skel-card" key={i}>
          <div className="skeleton skel-title" />
          <div className="skeleton skel-line" />
          <div className="skeleton skel-line" style={{ width: "80%" }} />
          <div className="skeleton skel-line" style={{ width: "40%" }} />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action, tone = "" }) {
  return (
    <div className="empty fade-up">
      {Icon && (
        <div className={`icon-box lg ${tone}`}>
          <Icon />
        </div>
      )}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Something went wrong" }) {
  return (
    <div className="empty fade-up" role="alert">
      <div className="icon-box lg red">
        <FiAlertTriangle />
      </div>
      <h3>{title}</h3>
      <p>{error?.message || "Please try again."}</p>
      {onRetry && (
        <button className="btn btn-primary" onClick={onRetry}>
          <FiRefreshCw /> Try again
        </button>
      )}
    </div>
  );
}

export function Alert({ type = "error", children }) {
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      <FiAlertTriangle style={{ marginTop: 3, flexShrink: 0 }} />
      <div>{children}</div>
    </div>
  );
}
