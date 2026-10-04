import { Link } from "react-router-dom";
import { FiArrowRight, FiUser, FiFolder } from "react-icons/fi";
import { FaFilePrescription, FaShieldHeart } from "react-icons/fa6";
import { userApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { ErrorState, PageLoader } from "../components/ui/Feedback";

export default function UserDashboard() {
  const { data, loading, error, reload } = useFetch(userApi.dashboard, []);
  if (loading) return <div className="container"><PageLoader /></div>;
  if (error) return <div className="container"><ErrorState error={error} onRetry={reload} /></div>;
  const count = data.responses?.length || 0;

  return (
    <div className="container">
      <section className="dash-hero fade-up">
        <div>
          <span className="eyebrow">MEDICARE Dashboard</span>
          <h1>Welcome back, {data.user.username} 👋</h1>
          <p>Manage your prescriptions and medical shop responses from one place.</p>
          {count > 0 && <span className="stat-pill" style={{ background: "rgba(255,255,255,.2)", color: "#fff" }}>{count} shop response{count !== 1 && "s"} received</span>}
        </div>
        <div className="big-icon"><FiUser /></div>
      </section>

      <div className="section-title"><div><span className="eyebrow">MEDICARE Features</span><h2>What would you like to do?</h2></div></div>
      <div className="action-grid">
        <Link to="/medicare/user/prescription/new" className="card card-hover action-card">
          <div className="icon-box lg"><FaFilePrescription /></div>
          <div><h3>Upload Prescription</h3><p>Upload your prescription and send it to registered medical shops in your city.</p><span className="go">Upload prescription <FiArrowRight /></span></div>
        </Link>
        <Link to="/medicare/user/prescriptions" className="card card-hover action-card">
          <div className="icon-box lg violet"><FiFolder /></div>
          <div><h3>My Prescriptions</h3><p>View your uploaded prescriptions and check medical shop responses.</p><span className="go">View prescriptions <FiArrowRight /></span></div>
        </Link>
      </div>

      <div className="card health-card">
        <div className="icon-box lg green"><FaShieldHeart /></div>
        <div>
          <h3>Your health information matters</h3>
          <p>MEDICARE helps you discover medicines, manage prescriptions and connect with nearby medical shops. Always consult a qualified healthcare professional before making treatment decisions.</p>
        </div>
      </div>
    </div>
  );
}
