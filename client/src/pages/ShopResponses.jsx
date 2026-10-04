import { Link } from "react-router-dom";
import { FiUser, FiEye } from "react-icons/fi";
import { FaInbox } from "react-icons/fa6";
import { shopApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonCards } from "../components/ui/Feedback";
import StatusBadge from "../components/ui/StatusBadge";
import { formatDate } from "../utils/format";

export default function ShopResponses() {
  const { data, loading, error, reload } = useFetch(shopApi.responses, []);
  const list = data?.responses || [];
  return (
    <div className="container">
      <PageHeader back={{ to: "/medicare/medical-shop/dashboard", label: "Back to Dashboard" }} eyebrow="Response History" title="Response History" text="View all prescription responses submitted by your medical shop." />
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState error={error} onRetry={reload} /> : list.length === 0 ? (
        <EmptyState icon={FaInbox} title="No Responses Yet" text="Your submitted prescription responses will appear here." action={<Link className="btn btn-primary" to="/medicare/medical-shop/prescriptions">View Prescription Requests</Link>} />
      ) : (
        <>
          <div className="stat-pill" style={{ marginBottom: 16 }}>Total responses: {list.length}</div>
          <div className="list">
            {list.map((r) => {
              const pr = r.prescription;
              return (
                <article className="card fade-up" key={r._id}>
                  <div className="row spread row-wrap">
                    <div className="row">
                      <div className="icon-box"><FiUser /></div>
                      <div><h3 style={{ margin: 0 }}>{pr?.user ? pr.user.username : "User no longer available"}</h3><span className="muted" style={{ fontSize: ".86rem" }}>{pr?.user ? pr.user.email : "Email unavailable"}</span></div>
                    </div>
                    <span className="badge badge-green">Response Submitted</span>
                  </div>
                  <div className="detail-grid">
                    <div className="detail-cell"><span>City</span><strong>{pr?.location ? pr.location.city : "Not available"}</strong></div>
                    <div className="detail-cell"><span>Prescription Date</span><strong>{pr ? formatDate(pr.createdAt) : "Not available"}</strong></div>
                    <div className="detail-cell"><span>Responded On</span><strong>{formatDate(r.respondedAt)}</strong></div>
                  </div>
                  <h4 style={{ margin: "18px 0 0", fontSize: ".78rem", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)" }}>Medicines</h4>
                  {r.medicines.map((m, i) => <div className="med-row" key={i}><span>{m.name}</span><StatusBadge status={m.available ? "available" : "unavailable"} /></div>)}
                  {r.note && <div className="note-block"><strong>Note</strong>{r.note}</div>}
                  {pr && <div style={{ marginTop: 16 }}><Link className="btn btn-soft btn-sm" to={`/medicare/medical-shop/prescriptions/${pr._id}`}><FiEye /> View Prescription</Link></div>}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
