import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiLogIn } from "react-icons/fi";
import { MdStorefront } from "react-icons/md";
import { shopApi } from "../services/medicareApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FormField, PasswordField } from "../components/ui/FormField";
import { Alert, Spinner } from "../components/ui/Feedback";

export function ShopLogin() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = "Please enter your email.";
    if (!form.password) errs.password = "Please enter your password.";
    setErrors(errs); setServerError("");
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await shopApi.login(form.username.trim(), form.password);
      await refresh();
      toast.success(res.message);
      navigate(res.redirect, { replace: true });
    } catch (err) { setServerError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="container auth-wrap">
      <div className="card auth-card fade-up">
        <div className="auth-head"><div className="icon-box lg teal"><MdStorefront /></div><h2>Medical Shop Login</h2><p>Login to manage your medical shop</p></div>
        <form className="stack" onSubmit={submit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <FormField id="email" label="Email" placeholder="Enter your email" autoComplete="username" value={form.username} onChange={set("username")} error={errors.username} />
          <PasswordField id="password" placeholder="Enter your password" autoComplete="current-password" value={form.password} onChange={set("password")} error={errors.password} />
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><Spinner /> Logging in…</> : <><FiLogIn /> Login</>}</button>
        </form>
        <div className="auth-foot"><span>Don't have an account?</span><Link to="/medicare/medical-shop/register">Register here</Link></div>
      </div>
    </div>
  );
}

// Same rules as schema.js (Joi). The server remains the source of truth.
const RULES = {
  shopName: (v) => (!v.trim() ? "Enter your shop name!" : v.trim().length < 5 ? "Shop name must be at least 5 characters." : !/^[A-Za-z0-9 .,&'()-]+$/.test(v.trim()) ? "Shop name contains invalid characters." : ""),
  ownerName: (v) => (!v.trim() ? "Enter Your Name!" : v.trim().length < 3 ? "Owner name must be at least 3 characters." : !/^[A-Za-z ]+$/.test(v.trim()) ? "Owner name can contain only letters and spaces." : ""),
  phone: (v) => (!/^[0-9]{10}$/.test(v.trim()) ? "Phone number must be exactly 10 digits." : ""),
  email: (v) => (!/^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(v.trim().toLowerCase()) ? "Please enter a valid email address." : ""),
  city: (v) => (!v.trim() ? "Enter a valid city!" : v.trim().length < 2 ? "City must be at least 2 characters." : !/^[A-Za-z ]+$/.test(v.trim()) ? "City can contain only letters and spaces." : ""),
  licenseNumber: (v) => (!v.trim() ? "Enter your license number." : v.trim().length < 5 ? "License number must be at least 5 characters." : !/^[A-Z0-9]+([/-][A-Z0-9]+)*$/.test(v.trim().toUpperCase()) ? "License number can contain only letters, numbers, / or - and cannot start or end with a special character." : ""),
  address: (v) => (v.trim().length < 10 ? "Enter your complete shop address (at least 10 characters)." : ""),
  password: (v) => (v.length < 6 ? "Password must be at least 6 characters." : "")
};

export function ShopRegister() {
  const [form, setForm] = useState({ shopName: "", ownerName: "", phone: "", email: "", city: "", licenseNumber: "", address: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };
  const blur = (k) => () => setErrors((er) => ({ ...er, [k]: RULES[k](form[k]) }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    Object.keys(RULES).forEach((k) => { const m = RULES[k](form[k]); if (m) errs[k] = m; });
    setErrors(errs); setServerError("");
    if (Object.keys(errs).length) return toast.error("Please fix the highlighted fields.");
    setBusy(true);
    try {
      const res = await shopApi.register(form);
      await refresh();
      toast.success(res.message);
      navigate(res.redirect, { replace: true });
    } catch (err) { setServerError(err.message); window.scrollTo({ top: 0, behavior: "smooth" }); } finally { setBusy(false); }
  };

  const f = (k, label, extra = {}) => (
    <FormField id={k} label={label} value={form[k]} onChange={set(k)} onBlur={blur(k)} error={errors[k]} {...extra} />
  );

  return (
    <div className="container auth-wrap">
      <div className="card auth-card wide fade-up">
        <div className="auth-head"><div className="icon-box lg teal"><MdStorefront /></div><h2>Medical Shop Registration</h2><p>Register your medical shop with MEDICARE</p></div>
        <form className="stack" onSubmit={submit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <div className="form-grid">
            {f("shopName", "Medical Shop Name", { placeholder: "Enter shop name" })}
            {f("ownerName", "Owner Name", { placeholder: "Enter owner name" })}
            {f("phone", "Phone Number", { placeholder: "10-digit phone number", inputMode: "numeric", maxLength: 10 })}
            {f("email", "Email", { type: "email", placeholder: "Enter your email", autoComplete: "email" })}
            {f("city", "City", { placeholder: "Enter city" })}
            {f("licenseNumber", "Medical License Number", { placeholder: "Enter license number", hint: "License number should be valid." })}
            <div className="full">{f("address", "Address", { as: "textarea", rows: 3, placeholder: "Enter complete shop address" })}</div>
            <div className="full"><PasswordField id="password" placeholder="Create password" autoComplete="new-password" value={form.password} onChange={set("password")} onBlur={blur("password")} error={errors.password} hint="At least 6 characters." /></div>
          </div>
          <div className="note-box"><MdStorefront style={{ marginTop: 2, flexShrink: 0 }} /><span>Your medical license will be verified before registration.</span></div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><Spinner /> Registering…</> : "Register Medical Shop"}</button>
        </form>
        <div className="auth-foot"><span>Already registered?</span><Link to="/medicare/medical-shop/login">Login here</Link></div>
      </div>
    </div>
  );
}
