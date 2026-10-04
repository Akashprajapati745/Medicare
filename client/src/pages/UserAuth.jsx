import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiLogIn, FiUserPlus } from "react-icons/fi";
import { userApi } from "../services/medicareApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FormField, PasswordField } from "../components/ui/FormField";
import { Alert, Spinner } from "../components/ui/Feedback";
import { EMAIL_RE } from "../utils/format";

export function UserLogin() {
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
    if (!form.username.trim()) errs.username = "Please enter your username.";
    if (!form.password) errs.password = "Please enter your password.";
    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await userApi.login(form.username, form.password);
      await refresh();
      if (!res.suspended) toast.success(res.message);
      navigate(res.redirect || "/medicare/user/dashboard", { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <div className="card auth-card fade-up">
        <div className="auth-head">
          <div className="icon-box lg"><FiLogIn /></div>
          <h2>Welcome Back</h2>
          <p>Login to your MEDICARE account</p>
        </div>
        <form className="stack" onSubmit={submit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <FormField id="username" label="Username" placeholder="Enter username" autoComplete="username" value={form.username} onChange={set("username")} error={errors.username} />
          <PasswordField id="password" placeholder="Enter password" autoComplete="current-password" value={form.password} onChange={set("password")} error={errors.password} />
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><Spinner /> Logging in…</> : "Login"}</button>
        </form>
        <div className="auth-foot"><span>Don't have an account?</span><Link to="/medicare/user/signup">Create Account</Link></div>
      </div>
    </div>
  );
}

export function UserSignup() {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = "Enter a username!";
    if (!EMAIL_RE.test(form.email.trim().toLowerCase())) errs.email = "Please enter a valid email address, e.g. example@gmail.com";
    if (form.password.length < 6) errs.password = "Password must be at least 6 characters.";
    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await userApi.signup(form);
      toast.success(res.message);
      navigate(res.redirect || "/medicare/user/login");
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <div className="card auth-card fade-up">
        <div className="auth-head">
          <div className="icon-box lg green"><FiUserPlus /></div>
          <h2>Create Account</h2>
          <p>Register to use MEDICARE</p>
        </div>
        <form className="stack" onSubmit={submit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <FormField id="username" label="Username" placeholder="Enter username" autoComplete="username" value={form.username} onChange={set("username")} error={errors.username} />
          <FormField id="email" label="Email" type="email" placeholder="Enter your email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
          <PasswordField id="password" placeholder="Enter password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 6 characters." />
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><Spinner /> Creating…</> : "Create Account"}</button>
        </form>
        <div className="auth-foot"><span>Already have an account?</span><Link to="/medicare/user/login">Login</Link></div>
      </div>
    </div>
  );
}
