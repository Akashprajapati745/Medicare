import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiShield, FiCheckCircle, FiXCircle, FiExternalLink, FiLogOut, FiLogIn } from "react-icons/fi";
import { MdStorefront } from "react-icons/md";
import { adminApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FormField, PasswordField } from "../components/ui/FormField";
import { Alert, EmptyState, ErrorState, SkeletonCards, Spinner } from "../components/ui/Feedback";
import { ConfirmModal } from "../components/ui/Modal";
import { formatDate } from "../utils/format";

export function AdminLogin() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const { isAdmin, user, shop, refresh, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // same redirects as the old isAdminLoginPageAllowed middleware
  useEffect(() => {
    if (loading) return;
    if (isAdmin) navigate("/medicare/admin/dashboard", { replace: true });
    else if (user) { toast.error("You are already logged in as a user."); navigate("/medicare/user/dashboard", { replace: true }); }
    else if (shop) { toast.error("You are already logged in as a medical shop."); navigate("/medicare/medical-shop/dashboard", { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isAdmin, user, shop]);

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!form.username.trim() || !form.password) return setServerError("Please enter the admin username and password.");
    setBusy(true);
    try {
      const res = await adminApi.login(form.username, form.password);
      await refresh();
      toast.success(res.message);
      navigate(res.redirect, { replace: true });
    } catch (err) { setServerError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="container auth-wrap">
      <div className="card auth-card fade-up">
        <div className="auth-head"><div className="icon-box lg violet"><FiShield /></div><h2>Admin Login</h2><p>Login to manage medical shop verification</p></div>
        <form className="stack" onSubmit={submit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <FormField id="username" label="Admin Username" placeholder="Enter admin username" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <PasswordField id="password" placeholder="Enter admin password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><Spinner /> Logging in…</> : <><FiLogIn /> Login as Admin</>}</button>
        </form>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(adminApi.dashboard, []);
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(null); // {shop, action}
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const res = confirm.action === "approve" ? await adminApi.approve(confirm.shop._id) : await adminApi.reject(confirm.shop._id);
      toast.success(res.message);
      setConfirm(null);
      reload();
    } catch (e) { toast.error(e.message); setConfirm(null); if (e.status === 404) reload(); } finally { setBusy(false); }
  };

  const logout = async () => {
    try { const res = await adminApi.logout(); await refresh(); toast.success(res.message); navigate(res.redirect); } catch (e) { toast.error(e.message); }
  };

  const shops = data?.pendingShops || [];
  const approving = confirm?.action === "approve";

  return (
    <div className="container">
      <div className="row spread row-wrap page-header">
        <div><span className="eyebrow">Admin</span><h1>Medical Shop Verification</h1><p>Review registered medical shops and verify their license.</p></div>
        <button className="btn btn-ghost" onClick={logout}><FiLogOut /> Logout</button>
      </div>

      {loading ? <SkeletonCards count={2} /> : error ? <ErrorState error={error} onRetry={reload} /> : shops.length === 0 ? (
        <EmptyState icon={FiCheckCircle} tone="green" title="No pending shops" text="There are no medical shops waiting for verification." />
      ) : (
        <div className="list">
          {shops.map((s) => (
            <article className="card admin-card fade-up" key={s._id}>
              <div className="row spread row-wrap">
                <div className="row"><div className="icon-box teal"><MdStorefront /></div><h3 style={{ margin: 0, fontSize: "1.15rem" }}>{s.shopName}</h3></div>
                <span className="badge badge-amber">Pending Verification</span>
              </div>
              <div className="details">
                <div><strong>Owner</strong>{s.ownerName}</div>
                <div><strong>Phone</strong>{s.phone}</div>
                <div><strong>Email</strong>{s.email}</div>
                <div><strong>City</strong>{s.city}</div>
                <div><strong>Address</strong>{s.address}</div>
                <div><strong>License Number</strong><span className="mono">{s.licenseNumber}</span></div>
                <div><strong>Registered On</strong>{formatDate(s.createAt || s.createdAt)}</div>
              </div>
              <div className="row row-wrap">
                <a className="btn btn-ghost" href="https://fdamfg.maharashtra.gov.in/" target="_blank" rel="noopener noreferrer"><FiExternalLink /> Verify License</a>
                <button className="btn btn-success" onClick={() => setConfirm({ shop: s, action: "approve" })}><FiCheckCircle /> Approve</button>
                <button className="btn btn-danger" onClick={() => setConfirm({ shop: s, action: "reject" })}><FiXCircle /> Reject</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)} onConfirm={run} busy={busy}
        icon={approving ? FiCheckCircle : FiXCircle} tone={approving ? "green" : "red"}
        title={approving ? "Approve Medical Shop" : "Reject Medical Shop"}
        message={approving ? "Have you verified this medical shop license and want to approve this registration?" : "Are you sure you want to reject this medical shop registration?"}
        confirmText={approving ? "Approve" : "Reject"} confirmClass={approving ? "btn-success" : "btn-danger"} />
    </div>
  );
}
