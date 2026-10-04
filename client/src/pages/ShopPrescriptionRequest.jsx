import { useState } from "react";
import { useParams } from "react-router-dom";
import { FiPlus, FiTrash2, FiFlag, FiCheckCircle, FiSend, FiZoomIn, FiAlertTriangle } from "react-icons/fi";
import { shopApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { useToast } from "../context/ToastContext";
import PageHeader from "../components/ui/PageHeader";
import { FormField } from "../components/ui/FormField";
import { Alert, ErrorState, PageLoader, Spinner } from "../components/ui/Feedback";
import Modal, { ConfirmModal } from "../components/ui/Modal";
import StatusBadge from "../components/ui/StatusBadge";
import { formatDate } from "../utils/format";

const blank = () => ({ key: Math.random().toString(36).slice(2), name: "", available: "" });

export default function ShopPrescriptionRequest() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => shopApi.prescription(id), [id]);
  const toast = useToast();
  const [rows, setRows] = useState([blank()]);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState(false);
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [zoom, setZoom] = useState(false);

  if (loading) return <div className="container"><PageLoader /></div>;
  if (error) return <div className="container"><ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} /></div>;

  const { prescription: p, existingResponse } = data;
  const update = (key, patch) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const filled = rows.filter((r) => r.name.trim());
    if (!filled.length || filled.some((r) => !r.available)) {
      setErrors(true);
      return toast.error(!filled.length ? "Please add at least one medicine." : "Select availability for every medicine.");
    }
    setErrors(false);
    setBusy(true);
    try {
      const res = await shopApi.respond(id, filled.map((r) => ({ name: r.name.trim(), available: r.available })), note);
      toast.success(res.message);
      reload();
    } catch (err) {
      setServerError(err.message);
      if (err.status === 409) reload();
    } finally { setBusy(false); }
  };

  const report = async () => {
    setReporting(true);
    try {
      const res = await shopApi.reportUser(id);
      toast.success(res.message);
      setReportOpen(false);
    } catch (err) {
      toast.error(err.message);
      setReportOpen(false);
    } finally { setReporting(false); }
  };

  return (
    <div className="container container-sm">
      <PageHeader back={{ to: "/medicare/medical-shop/prescriptions", label: "Back to Requests" }} eyebrow="Prescription Request" title="Review Prescription" text="Check the prescription image and enter the medicines that your medical shop can provide." />

      <section className="card fade-up">
        <div className="detail-grid" style={{ marginTop: 0 }}>
          <div className="detail-cell"><span>User</span><strong>{p.user ? p.user.username : "User unavailable"}</strong></div>
          <div className="detail-cell"><span>Email</span><strong style={{ wordBreak: "break-all" }}>{p.user ? p.user.email : "Email unavailable"}</strong></div>
          <div className="detail-cell"><span>City</span><strong>{p.location.city}</strong></div>
          <div className="detail-cell"><span>Requested On</span><strong>{formatDate(p.createdAt)}</strong></div>
        </div>
      </section>

      <section className="card fade-up" style={{ marginTop: 20 }}>
        <div className="row spread row-wrap" style={{ marginBottom: 14 }}>
          <div><span className="eyebrow" style={{ marginBottom: 0 }}>Prescription Image</span><h2 style={{ margin: 0, fontSize: "1.25rem" }}>View Prescription</h2></div>
          {p.prescriptionImage && <button className="btn btn-outline-danger btn-sm" onClick={() => setReportOpen(true)}><FiFlag /> Report User</button>}
        </div>
        <div className="rx-image" onClick={() => setZoom(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setZoom(true)} aria-label="Open full size">
          <img src={p.prescriptionImage} alt="Prescription" />
          <span className="zoom"><FiZoomIn /> Click to enlarge</span>
        </div>
      </section>

      <section className="card fade-up" style={{ marginTop: 20 }}>
        <span className="eyebrow">Medicine Availability</span>
        <h2 style={{ fontSize: "1.25rem" }}>Enter Medicines</h2>
        <p className="muted">Add the medicines visible in the prescription and mark whether each one is available.</p>

        {existingResponse ? (
          <div>
            <div className="alert alert-success" style={{ marginBottom: 14 }}>
              <FiCheckCircle style={{ marginTop: 3 }} />
              <div><strong>Response Already Submitted</strong><div>You have already responded to this prescription.</div></div>
            </div>
            {existingResponse.medicines.map((m, i) => <div className="med-row" key={i}><span>{m.name}</span><StatusBadge status={m.available ? "available" : "unavailable"} /></div>)}
            {existingResponse.note && <div className="note-block"><strong>Note</strong>{existingResponse.note}</div>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            {serverError && <div style={{ marginBottom: 14 }}><Alert>{serverError}</Alert></div>}
            {rows.map((r, i) => (
              <div className="med-form-row" key={r.key}>
                <div className="no">{i + 1}</div>
                <FormField id={`n-${r.key}`} label="Medicine Name" placeholder="Enter medicine name" value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} error={errors && !r.name.trim() && rows.length === 1 ? "Required" : ""} />
                <FormField id={`a-${r.key}`} label="Availability" as="select" className="avail" value={r.available} onChange={(e) => update(r.key, { available: e.target.value })} error={errors && r.name.trim() && !r.available ? "Required" : ""}>
                  <option value="">Select availability</option>
                  <option value="true">Available</option>
                  <option value="false">Unavailable</option>
                </FormField>
                <button type="button" className="icon-btn danger" aria-label="Remove medicine" disabled={rows.length === 1} onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} style={{ marginBottom: 2 }}><FiTrash2 /></button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost" onClick={() => setRows((r) => [...r, blank()])}><FiPlus /> Add Medicine</button>

            <div style={{ marginTop: 20 }}>
              <FormField id="note" as="textarea" rows={4} label="Note (Optional)" placeholder="Add any additional information for the user..." value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 20 }} disabled={busy}>{busy ? <><Spinner /> Submitting…</> : <><FiSend /> Submit Response</>}</button>
          </form>
        )}
      </section>

      <ConfirmModal open={reportOpen} onClose={() => setReportOpen(false)} onConfirm={report} busy={reporting} icon={FiAlertTriangle} title="Report User"
        message="Are you sure you want to report this user for this prescription?" warning="This report will be recorded against the user account." confirmText="Report User" />

      <Modal open={zoom} onClose={() => setZoom(false)} wide label="Prescription image">
        <img src={p.prescriptionImage} alt="Prescription, full size" style={{ width: "100%", maxHeight: "80vh", objectFit: "contain", borderRadius: 12 }} />
        <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setZoom(false)}>Close</button></div>
      </Modal>
    </div>
  );
}
