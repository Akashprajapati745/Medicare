import { Link } from "react-router-dom";
import { FiUser, FiMail, FiMapPin, FiCalendar } from "react-icons/fi";
import { FaFilePrescription, FaInbox } from "react-icons/fa6";
import { shopApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonCards } from "../components/ui/Feedback";
import { formatDate } from "../utils/format";

export default function ShopPrescriptions() {
  const { data, loading, error, reload } = useFetch(shopApi.prescriptions, []);
  const list = data?.prescriptions || [];
  return (
    <div className="container">
      <PageHeader back={{ to: "/medicare/medical-shop/dashboard", label: "Back to Dashboard" }} eyebrow="MEDICARE" title="Prescription Requests" text="View prescription requests received from users in your city." />
      {loading ? <SkeletonCards count={3} grid /> : error ? <ErrorState error={error} onRetry={reload} /> : list.length === 0 ? (
        <EmptyState icon={FaInbox} title="No Prescription Requests" text="There are no prescription requests available for your medical shop right now." />
      ) : (
        <div className="med-grid">
          {list.map((p, i) => (
            <article className="card card-hover fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} key={p._id}>
              <div className="row spread">
                <div className="row"><div className="icon-box"><FaFilePrescription /></div><div><h3 style={{ margin: 0, fontSize: "1.05rem" }}>Prescription Request</h3><span className="muted" style={{ fontSize: ".85rem" }}>{p.location.city}</span></div></div>
                <span className={`badge ${p.hasResponded ? "badge-green" : "badge-amber"}`}>{p.hasResponded ? "Response Received" : "Pending Response"}</span>
              </div>
              <div style={{ margin: "18px 0" }}>
                {[[FiUser, "User", p.user.username], [FiMail, "Email", p.user.email], [FiMapPin, "City", p.location.city], [FiCalendar, "Requested", formatDate(p.createdAt)]].map(([I, k, v]) => (
                  <div className="kv" key={k}><span><I style={{ verticalAlign: "-2px" }} /> {k}</span><strong style={{ wordBreak: "break-all" }}>{v}</strong></div>
                ))}
              </div>
              <Link to={`/medicare/medical-shop/prescriptions/${p._id}`} className="btn btn-primary btn-block">View Prescription</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
