import { useState } from "react";
import { useParams } from "react-router-dom";
import { FiZoomIn } from "react-icons/fi";
import { FaStore, FaInbox } from "react-icons/fa6";
import { userApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/ui/PageHeader";
import { EmptyState, ErrorState, PageLoader } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import StatusBadge from "../components/ui/StatusBadge";
import { formatDate } from "../utils/format";

export default function PrescriptionDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => userApi.prescription(id), [id]);
  const [zoom, setZoom] = useState(false);

  if (loading) return <div className="container"><PageLoader /></div>;
  if (error) return <div className="container"><ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} title={error.status === 404 ? "Prescription not found." : undefined} /></div>;

  const { prescription: p, responses } = data;
  return (
    <div className="container container-sm">
      <PageHeader back={{ to: "/medicare/user/prescriptions", label: "My Prescriptions" }} eyebrow="My Prescription" title="Prescription Details" text="View your uploaded prescription and responses from registered medical shops." />

      <section className="card fade-up">
        <div className="row spread row-wrap" style={{ marginBottom: 16 }}>
          <div><span className="eyebrow" style={{ marginBottom: 0 }}>Prescription Image</span><h2 style={{ margin: 0, fontSize: "1.25rem" }}>Your Prescription</h2></div>
          <StatusBadge status={p.status} />
        </div>
        <div className="rx-image" onClick={() => setZoom(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setZoom(true)} aria-label="Open full size">
          <img src={p.prescriptionImage} alt="Uploaded prescription" />
          <span className="zoom"><FiZoomIn /> Click to enlarge</span>
        </div>
        <div className="detail-grid">
          <div className="detail-cell"><span>City</span><strong>{p.location?.city}</strong></div>
          <div className="detail-cell"><span>Uploaded</span><strong>{formatDate(p.createdAt)}</strong></div>
          <div className="detail-cell"><span>Location</span><strong>{p.location?.latitude && p.location?.longitude ? "Captured" : "Not provided"}</strong></div>
          <div className="detail-cell"><span>Shops Contacted</span><strong>{p.medicalShops.length}</strong></div>
        </div>
      </section>

      <div className="section-title"><div><span className="eyebrow">Medical Shop Responses</span><h2>Availability Results</h2><p className="muted" style={{ margin: 0 }}>See which medicines each medical shop has available.</p></div></div>

      {!responses?.length ? (
        <EmptyState icon={FaInbox} title="No Responses Yet" text="Medical shops have not responded to this prescription yet. Please check again later."
          action={<button className="btn btn-ghost" onClick={reload}>Refresh</button>} />
      ) : (
        <div className="list">
          {responses.map((r) => {
            const avail = r.medicines.filter((m) => m.available).length;
            return (
              <article className="card resp-card fade-up" key={r._id}>
                <div className="head">
                  <div className="icon-box green"><FaStore /></div>
                  <div style={{ minWidth: 0 }}><h3 style={{ margin: 0 }}>{r.medicalShop?.shopName}</h3><div className="muted" style={{ fontSize: ".86rem" }}>{r.medicalShop?.address}, {r.medicalShop?.city}</div></div>
                  <div className="score">{avail}/{r.medicines.length}<small>Available</small></div>
                </div>
                {r.medicines.map((m, i) => <div className="med-row" key={i}><span>{m.name}</span><StatusBadge status={m.available ? "available" : "unavailable"} /></div>)}
                {r.note && <div className="note-block"><strong>Shop Note</strong>{r.note}</div>}
                <div className="muted" style={{ fontSize: ".82rem", marginTop: 14 }}>Responded on {formatDate(r.respondedAt)}</div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={zoom} onClose={() => setZoom(false)} wide label="Prescription image">
        <img src={p.prescriptionImage} alt="Uploaded prescription, full size" style={{ width: "100%", maxHeight: "80vh", objectFit: "contain", borderRadius: 12 }} />
        <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setZoom(false)}>Close</button></div>
      </Modal>
    </div>
  );
}
