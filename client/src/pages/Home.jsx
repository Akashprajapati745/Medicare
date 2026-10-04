import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FiArrowRight, FiSearch, FiDatabase, FiXCircle, FiX, FiTag, FiInfo } from "react-icons/fi";
import { FaCapsules, FaFlask, FaPills, FaCodeCompare } from "react-icons/fa6";
import useReveal from "../hooks/useReveal";

const FEATURES = [
  { icon: FiSearch, tone: "", title: "Medicine Search", text: "Search medicines by their brand name and quickly find matching medicines from our dataset." },
  { icon: FaFlask, tone: "green", title: "Composition Matching", text: "Identify medicines with the same active composition and compare available alternatives." },
  { icon: FiTag, tone: "amber", title: "Price Comparison", text: "Compare medicine prices and discover potentially more affordable alternatives." },
  { icon: FiInfo, tone: "teal", title: "Medicine Information", text: "View composition, manufacturer, description and available side-effect information." },
  { icon: FaCodeCompare, tone: "pink", title: "Alternative Medicines", text: "Find alternative brands containing the same composition as the selected medicine." },
  { icon: FiDatabase, tone: "violet", title: "Large Dataset", text: "Explore information from a large Indian medicine dataset containing hundreds of thousands of records." }
];

const STEPS = [
  { icon: FiSearch, title: "Search", text: "Enter the name of a medicine you want to find." },
  { icon: FaFlask, title: "Analyze", text: "MEDICARE checks the medicine's composition in the dataset." },
  { icon: FaCodeCompare, title: "Compare", text: "Discover medicines with matching compositions and compare prices." },
  { icon: FiInfo, title: "Explore", text: "Open a medicine to see its available information." }
];

export default function Home() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [dismissed, setDismissed] = useState(false);
  const shopRejected = params.get("shopRejected") === "1" && !dismissed;
  useReveal();

  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/medicare/medicines/search?q=${encodeURIComponent(q.trim())}` : "/medicare/medicines/search");
  };

  const closeAlert = () => {
    setDismissed(true);
    params.delete("shopRejected");
    setParams(params, { replace: true });
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          {shopRejected && (
            <div className="shop-rejected-alert" role="alert">
              <div className="row">
                <FiXCircle size={26} />
                <div>
                  <h3>Medical Shop Registration Rejected</h3>
                  <p>Your medical shop was rejected. Please try again.</p>
                </div>
              </div>
              <button className="icon-btn" onClick={closeAlert} aria-label="Dismiss"><FiX /></button>
            </div>
          )}

          <div className="hero-grid">
            <div className="fade-up">
              <div className="hero-badge"><span className="pulse-dot" /> Smart Medicine Discovery</div>
              <h1>Find the right <span className="grad">medicine</span> with confidence.</h1>
              <p className="lead">
                MEDICARE helps you search medicines, understand their composition, compare alternatives and discover
                affordable options from a single platform.
              </p>

              <form className="hero-search" onSubmit={submit} role="search">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “Augmentin 625 Duo Tablet”" aria-label="Search medicine" />
                <button className="btn btn-primary" type="submit"><FiSearch /> <span>Search</span></button>
              </form>

              <div className="hero-actions">
                <Link to="/medicare/medicines/search" className="btn btn-ghost btn-lg">Search Medicines <FiArrowRight /></Link>
                <a href="#features" className="btn btn-ghost btn-lg">Explore Features</a>
              </div>
              <div className="hero-trust">
                <span><FiDatabase /> Large Medicine Dataset</span>
                <span><FaFlask /> Composition Based Search</span>
              </div>
            </div>

            <div className="hero-visual" aria-hidden="true">
              <div className="orbit o1" />
              <div className="orbit o2" />
              <div className="med-card">
                <div className="row">
                  <div className="icon-box"><FaCapsules /></div>
                  <span className="badge badge-green">Smart comparison</span>
                </div>
                <p className="muted" style={{ margin: "16px 0 0", fontSize: ".8rem" }}>Search a medicine to see</p>
                <h3>Composition &amp; alternatives</h3>
                <p className="muted" style={{ fontSize: ".88rem", margin: 0 }}><FaFlask /> Same salt, different brands</p>
                <hr />
                <div className="row">
                  <div><span className="muted" style={{ fontSize: ".78rem" }}>Compare prices</span><div className="price-lg">Lowest first</div></div>
                  <div className="icon-box"><FiArrowRight /></div>
                </div>
              </div>
              <div className="floating f1">
                <div className="icon-box green"><FaPills /></div>
                <div><strong>Alternatives</strong><span>Cheapest first</span></div>
              </div>
              <div className="floating f2">
                <div className="icon-box"><FiSearch /></div>
                <div><strong>Smart Search</strong><span>Composition based</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="container">
          <div className="section-heading reveal">
            <span className="eyebrow">Features</span>
            <h2>Everything you need to <span className="grad">understand medicines.</span></h2>
            <p>MEDICARE is designed to make medicine discovery simpler, faster and more informative.</p>
          </div>
          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <div className="card card-hover feature-card reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }} key={f.title}>
                <div className={`icon-box ${f.tone}`}><f.icon /></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt" id="how-it-works">
        <div className="container">
          <div className="section-heading reveal">
            <span className="eyebrow">How it works</span>
            <h2>Simple search. <span className="grad">Smarter results.</span></h2>
          </div>
          <div className="steps-grid">
            {STEPS.map((s, i) => (
              <div className="step-card reveal" style={{ transitionDelay: `${i * 90}ms` }} key={s.title}>
                <div className="step-num">{String(i + 1).padStart(2, "0")}</div>
                <div className="icon-box" style={{ marginBottom: 14 }}><s.icon /></div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-box reveal">
            <div>
              <span className="eyebrow">Get started</span>
              <h2>Start exploring medicines.</h2>
              <p>Search the MEDICARE dataset and discover medicine information in seconds.</p>
            </div>
            <Link to="/medicare/medicines/search" className="btn btn-primary btn-lg">Search Medicine <FiArrowRight /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
