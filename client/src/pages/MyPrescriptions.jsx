import { useState } from "react";
import { Link } from "react-router-dom";
import { FiEye, FiTrash2, FiMapPin, FiCalendar, FiAlertTriangle } from "react-icons/fi";
import { FaFilePrescription } from "react-icons/fa6";
import { userApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { useToast } from "../context/ToastContext";
import PageHeader from "../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonCards } from "../components/ui/Feedback";
import { ConfirmModal } from "../components/ui/Modal";
import StatusBadge from "../components/ui/StatusBadge";
import { formatDate } from "../utils/format";

function summary(p) {
  if (p.totalShops === 0) return <span className="badge badge-gray">No Medical Shops</span>;
  if (p.responseCount === 0) return <StatusBadge status="pending" >Pending Response</StatusBadge>;
  if (p.responseCount < p.totalShops) return <span className="badge badge-blue">{p.responseCount}/{p.totalShops} Responses Received</span>;
  return <span className="badge badge-green">All Responses Received</span>;
}

export default function MyPrescriptions() {
  const { data, loading, error, reload } = useFetch(userApi.prescriptions, []);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const res = await userApi.deletePrescription(toDelete);
      toast.success(res.message);
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error(e.message);
      if (e.status === 404) { setToDelete(null); reload(); }
    } finally {
      setBusy(false);
    }
  };

  const list = data?.prescriptions || [];
  return (
    <div className="container">
      <PageHeader eyebrow="MEDICARE" title="My Prescriptions" text="View your uploaded prescriptions and check their status." />
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState error={error} onRetry={reload} /> : list.length === 0 ? (
        <EmptyState icon={FaFilePrescription} title="No prescriptions yet" text="You have not uploaded any prescriptions yet." action={<Link className="btn btn-primary" to="/medicare/user/prescription/new">Upload Prescription</Link>} />
      ) : (
        <div className="list">
          {list.map((p, i) => (
            <article className="card card-hover fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} key={p._id}>
              <div className="list-item" style={{ padding: 0 }}>
                <div className="icon-box lg"><FaFilePrescription /></div>
                <div className="grow">
                  <div className="row row-wrap"><h3 style={{ margin: 0 }}>Prescription</h3>{summary(p)}</div>
                  <div className="meta-line" style={{ marginTop: 6 }}>
                    <span><FiMapPin /> {p.location?.city}</span>
                    <span><FiCalendar /> Uploaded on {formatDate(p.createdAt)}</span>
                  </div>
                  {p.medicalShops?.length > 0 && (
                    <div className="shop-status-list">
                      {p.medicalShops.map((s) => {
                        const done = p.respondedShopIds.includes(s._id);
                        return <span className="mini-pill" key={s._id}><span className={`dot ${done ? "green" : ""}`} />{s.shopName} · {s.city} · {done ? "Response Received" : "Pending Response"}</span>;
                      })}
                    </div>
                  )}
                </div>
                <div className="row">
                  <Link to={`/medicare/user/prescriptions/${p._id}`} className="icon-btn" title="View prescription" aria-label="View prescription"><FiEye /></Link>
                  <button className="icon-btn danger" title="Delete prescription" aria-label="Delete prescription" onClick={() => setToDelete(p._id)}><FiTrash2 /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <ConfirmModal open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={confirmDelete} busy={busy} icon={FiAlertTriangle} title="Delete Prescription?"
        message="Are you sure you want to delete this prescription?" warning="This will also remove it from medical shops." confirmText="Delete" />
    </div>
  );
}
