import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaShieldHalved } from "react-icons/fa6";
import { userApi } from "../services/medicareApi";
import { useAuth } from "../context/AuthContext";

export default function Suspended() {
  const [seconds, setSeconds] = useState(10);
  const [error, setError] = useState("");
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const done = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (seconds > 0 || done.current) return;
    done.current = true;
    userApi.completeSuspension()
      .then(async (res) => { await refresh(); navigate(res.redirect || "/medicare", { replace: true }); })
      .catch((e) => { done.current = false; setError(e.message); setSeconds(5); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  return (
    <div className="container">
      <div className="card suspended-card fade-up">
        <div className="icon-box lg red" style={{ margin: "0 auto 18px" }}><FaShieldHalved /></div>
        <h1 style={{ fontSize: "1.8rem" }}>Account Suspended</h1>
        <p className="muted">Your MEDICARE account has been suspended because it received reports from multiple medical shops.</p>
        <p style={{ fontWeight: 700 }}>Your account will now be removed from MEDICARE.</p>
        <div className="countdown" aria-live="polite">{Math.max(seconds, 0)}</div>
        {error && <p className="field-error" style={{ marginTop: 14 }}>{error} Retrying…</p>}
      </div>
    </div>
  );
}
