import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiClock, FiCheckCircle, FiXCircle, FiUser, FiMapPin, FiCalendar, FiEye } from "react-icons/fi";
import { FaFilePrescription, FaClockRotateLeft, FaInbox } from "react-icons/fa6";
import { MdStorefront } from "react-icons/md";
import { shopApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import { EmptyState, ErrorState, PageLoader } from "../components/ui/Feedback";
import { formatDate } from "../utils/format";

/* Same state machine as the original dashboard script:
   pending -> approved (10 s wait) -> unlocked, or rejected -> 10 s -> removed. */
function VerificationOverlay({ status, onUnlocked }) {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [view, setView] = useState(null); // {kind, seconds}
  const rejecting = useRef(false);
  const wasLocked = useRef(false);
  const unlockedCb = useRef(onUnlocked);
  unlockedCb.current = onUnlocked;

  useEffect(() => {
    let stop = false;
    let timer;

    const check = async () => {
      let next = 1000;
      try {
        const data = await shopApi.verificationStatus();
        if (stop) return;

        if (data.status === "deleted" || data.status === "logged_out") {
          await refresh();
          navigate("/medicare?shopRejected=1", { replace: true });
          return;
        }
        if (data.status === "pending") { wasLocked.current = true; setView({ kind: "pending" }); }
        else if (data.status === "rejected") {
          wasLocked.current = true;
          if (!rejecting.current) {
            rejecting.current = true;
            let s = 10;
            setView({ kind: "rejected", seconds: s });
            const iv = setInterval(async () => {
              s -= 1;
              if (s > 0) return setView({ kind: "rejected", seconds: s });
              clearInterval(iv);
              try {
                const res = await shopApi.completeRejection();
                await refresh();
                navigate(res.redirect || "/medicare", { replace: true });
              } catch { rejecting.current = false; }
            }, 1000);
          }
        } else if (data.status === "approved") {
          const left = Math.max(0, Math.ceil(((data.featuresAvailableAt ? new Date(data.featuresAvailableAt).getTime() : Date.now()) - Date.now()) / 1000));
          if (left > 0) { wasLocked.current = true; setView({ kind: "approved", seconds: left }); }
          else {
            setView(null);
            next = 5000; // fully active: keep watching (e.g. rejection) but less often
            if (wasLocked.current) { wasLocked.current = false; await refresh(); unlockedCb.current?.(); }
          }
        } else { setView(null); next = 5000; }
      } catch { next = 3000; }
      if (!stop) timer = setTimeout(check, next);
    };

    check();
    return () => { stop = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!view) return null;
  const cfg = {
    pending: { icon: <FiClock />, tone: "amber", title: "License Verification Pending", msg: "Your medical shop registration has been submitted successfully and is awaiting admin verification.", count: "Please wait for admin approval.", bar: true },
    approved: { icon: <FiCheckCircle />, tone: "green", title: "Verification Completed", msg: "Your verification is completed. Please wait while we enable your medical shop features.", count: `Features will be available in ${view.seconds} seconds.`, bar: true },
    rejected: { icon: <FiXCircle />, tone: "red", title: "Medical Shop Rejected", msg: "Your medical shop was rejected. Please try again.", count: `You will be logged out in ${view.seconds} seconds.` }
  }[view.kind];

  return (
    <div className="verify-overlay" role="alertdialog" aria-live="polite" aria-label={cfg.title}>
      <div className="verify-card">
        <div className={`icon-box lg ${cfg.tone}`}>{cfg.icon}</div>
        <h2>{cfg.title}</h2>
        <p>{cfg.msg}</p>
        <div className="verify-count">{cfg.count}</div>
        {cfg.bar && <div className="progress"><i /></div>}
      </div>
    </div>
  );
}

export default function ShopDashboard() {
  const { data, loading, error, reload, reloadSilent } = useFetch(shopApi.dashboard, []);
  if (loading) return <div className="container"><PageLoader /></div>;
  if (error) return <div className="container"><ErrorState error={error} onRetry={reload} /></div>;

  const { shop, pendingPrescriptions, responses } = data;
  const locked = shop.status !== "approved" || (shop.featuresAvailableAt && new Date() < new Date(shop.featuresAvailableAt));
  const pend = pendingPrescriptions.length;

  return (
    <div className="container">
      <VerificationOverlay status={shop.status} onUnlocked={reloadSilent} />

      <section className="dash-hero teal fade-up">
        <div>
          <span className="eyebrow">MEDICARE Shop Dashboard</span>
          <h1>Welcome back, {shop.shopName} 👋</h1>
          <p>Manage prescription requests and respond to users from one place.</p>
        </div>
        <div className="big-icon"><MdStorefront /></div>
      </section>

      <div className="section-title"><div><span className="eyebrow">MEDICARE Features</span><h2>What would you like to do?</h2></div></div>
      <div className="action-grid">
        <Link to="/medicare/medical-shop/prescriptions" className="card card-hover action-card" aria-disabled={locked}>
          <div className="icon-box lg"><FaFilePrescription /></div>
          <div><h3>Prescription Requests</h3><p>View prescriptions sent to your medical shop and respond to users.</p><span className="badge badge-amber">{pend} pending request{pend !== 1 && "s"}</span></div>
        </Link>
        <Link to="/medicare/medical-shop/responses" className="card card-hover action-card" aria-disabled={locked}>
          <div className="icon-box lg violet"><FaClockRotateLeft /></div>
          <div><h3>Response History</h3><p>View all prescription responses submitted by your medical shop.</p><span className="badge badge-violet">{responses.length} response{responses.length !== 1 && "s"}</span></div>
        </Link>
      </div>

      <div className="section-title">
        <div><span className="eyebrow">Prescription Requests</span><h2>Pending Requests</h2></div>
        {pend > 0 && <Link to="/medicare/medical-shop/prescriptions" className="btn btn-ghost btn-sm">View all <FiArrowRight /></Link>}
      </div>
      {pend === 0 ? (
        <EmptyState icon={FaInbox} title="No pending requests" text="New prescription requests from users will appear here." />
      ) : (
        <div className="list">
          {pendingPrescriptions.slice(0, 4).map((p) => (
            <article className="card card-hover list-item fade-up" key={p._id}>
              <div className="icon-box"><FaFilePrescription /></div>
              <div className="grow">
                <h3>{p.user.username}</h3>
                <div className="meta-line"><span><FiMapPin /> {p.location.city}</span><span><FiCalendar /> {formatDate(p.createdAt)}</span></div>
              </div>
              <Link to={`/medicare/medical-shop/prescriptions/${p._id}`} className="btn btn-soft btn-sm"><FiEye /> View</Link>
            </article>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 32 }}>
        <span className="badge badge-green"><FiCheckCircle /> Registered Medical Shop</span>
        <h2 style={{ margin: "10px 0 0" }}>{shop.shopName}</h2>
        <div className="shop-info-grid">
          {[["Owner", shop.ownerName], ["Email", shop.email], ["Phone", shop.phone], ["City", shop.city]].map(([k, v]) => (
            <div className="detail-cell" key={k}><span>{k}</span><strong style={{ wordBreak: "break-all" }}>{v}</strong></div>
          ))}
        </div>
      </div>
    </div>
  );
}
