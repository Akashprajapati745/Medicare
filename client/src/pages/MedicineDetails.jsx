import { useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FiChevronRight, FiInfo, FiAlertTriangle, FiAlertCircle, FiMapPin, FiCheckCircle, FiNavigation, FiMap, FiPhone, FiCrosshair, FiSearch } from "react-icons/fi";
import { FaRobot, FaPills, FaStore } from "react-icons/fa6";
import { medicineApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import { Alert, EmptyState, ErrorState, PageLoader, Spinner } from "../components/ui/Feedback";
import { useToast } from "../context/ToastContext";
import { calculateDistance, distanceText, formatPrice } from "../utils/format";

/* Renders the Gemini answer without dangerouslySetInnerHTML.
   Same formatting rules as the original formatAIResponse(): numbered headings,
   **bold**, "- " bullets. React escapes all text, so no HTML can be injected. */
function renderInline(text) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}
function AiAnswer({ text }) {
  return (
    <div className="ai-result">
      {String(text).split("\n").map((raw, i) => {
        const line = raw.trim();
        if (!line) return null;
        const heading = line.match(/^(\d+)\.\s+(.*)$/);
        if (heading) return <div className="ai-h" key={i}>{heading[1]}. {renderInline(heading[2].replace(/^\*\*(.*)\*\*$/, "$1"))}</div>;
        const bullet = line.match(/^[-*]\s+(.*)$/);
        if (bullet) return <div className="ai-b" key={i}><span>{renderInline(bullet[1])}</span></div>;
        return <p className="ai-p" key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function AskAI({ name }) {
  const [state, setState] = useState({ busy: false, answer: null, error: null });
  const ask = async () => {
    setState({ busy: true, answer: null, error: null });
    try {
      const d = await medicineApi.ai(name);
      if (!d.success) throw new Error(d.message);
      setState({ busy: false, answer: d.answer, error: null });
    } catch (e) {
      setState({ busy: false, answer: null, error: e.network ? e.message : "Unable to get AI information right now. Please try again later." });
    }
  };
  return (
    <div className="card ai-card">
      <div className="row row-wrap spread">
        <div className="row">
          <div className="icon-box violet"><FaRobot /></div>
          <div><strong>AI Medicine Assistant</strong><div className="muted" style={{ fontSize: ".86rem" }}>A simple explanation of this medicine from the MEDICARE data.</div></div>
        </div>
        <button className="btn btn-ai" onClick={ask} disabled={state.busy}>
          {state.busy ? <><Spinner /> AI is thinking...</> : <><FaRobot /> Ask AI About This Medicine</>}
        </button>
      </div>
      {state.error && <div style={{ marginTop: 16 }}><Alert>{state.error}</Alert></div>}
      {state.answer && <AiAnswer text={state.answer} />}
    </div>
  );
}

function usePharmacies(medicine) {
  const toast = useToast();
  const sectionRef = useRef(null);
  const [state, setState] = useState({ status: "idle", list: [], origin: null, error: null });

  const find = () => {
    setState({ status: "locating", list: [], origin: null, error: null });
    requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

    if (!navigator.geolocation) {
      setState({ status: "unsupported", list: [], origin: null, error: null });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        setState((s) => ({ ...s, status: "loading" }));
        try {
          const data = await medicineApi.nearby(lat, lng, medicine);
          if (data.error) throw new Error(data.error);
          const list = (data.pharmacies || [])
            .map((p) => {
              const plat = Number(p.latitude), plng = Number(p.longitude);
              if (!Number.isFinite(plat) || !Number.isFinite(plng)) return null;
              return { ...p, distance: calculateDistance(lat, lng, plat, plng) };
            })
            .filter(Boolean)
            .sort((a, b) => a.distance - b.distance);
          setState({ status: "done", list, origin: { lat, lng }, error: null });
        } catch (e) {
          setState({ status: "error", list: [], origin: null, error: e });
          toast.error(e.message);
        }
      },
      () => setState({ status: "denied", list: [], origin: null, error: null }),
      { timeout: 20000 }
    );
  };

  const busy = state.status === "locating" || state.status === "loading";
  return { state, find, busy, sectionRef };
}

function PharmacyButton({ ph }) {
  return (
    <button className="btn btn-primary btn-block" onClick={ph.find} disabled={ph.busy} style={{ marginTop: 18 }}>
      {ph.busy ? <><Spinner /> Finding Pharmacies...</> : <><FiMapPin /> Find Nearby Pharmacies</>}
    </button>
  );
}

function PharmacyResults({ ph, medicine }) {
  const { state, find, busy, sectionRef } = ph;
  return (
    <>
      {state.status !== "idle" && (
        <section className="card fade-up" ref={sectionRef} id="pharmacySection" style={{ marginTop: 24, scrollMarginTop: 90 }}>
          <span className="eyebrow">MEDICARE Location</span>
          <h2>Nearby Pharmacies</h2>
          <p className="muted">Looking for <strong>{medicine}</strong> near your current location.</p>

          {busy && <div className="pharm-list" aria-busy="true">{[0, 1, 2].map((i) => <div className="skel-card" key={i}><div className="skeleton skel-title" /><div className="skeleton skel-line" /><div className="skeleton skel-line" style={{ width: "50%" }} /></div>)}</div>}
          {state.status === "unsupported" && <EmptyState icon={FiCrosshair} tone="red" title="Location not supported" text="Your browser does not support location services." />}
          {state.status === "denied" && <EmptyState icon={FiCrosshair} tone="amber" title="Location access required" text="Please allow location access to find nearby pharmacies." action={<button className="btn btn-primary" onClick={find}>Try again</button>} />}
          {state.status === "error" && <ErrorState error={state.error} onRetry={find} title="Unable to find pharmacies" />}
          {state.status === "done" && state.list.length === 0 && <EmptyState icon={FaStore} title="No pharmacies found" text="We couldn't find nearby pharmacies." />}
          {state.status === "done" && state.list.length > 0 && (
            <>
              <div className="pharm-summary">
                <span className="badge badge-green"><FiCheckCircle /> {state.list.length} pharmacies found near you</span>
                <span className="badge badge-amber"><FiAlertCircle /> Stock availability is not verified</span>
              </div>
              <div className="pharm-list">
                {state.list.map((p, i) => {
                  const mapUrl = `https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=18/${p.latitude}/${p.longitude}`;
                  const dirUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${state.origin.lat}%2C${state.origin.lng}%3B${p.latitude}%2C${p.longitude}`;
                  return (
                    <article className="card card-hover pharm-card fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} key={p.id}>
                      <div className="icon-box green"><FaStore /></div>
                      <div style={{ minWidth: 0 }}>
                        <h3>{p.name}</h3>
                        <p><FiMapPin /> {p.address || "Address not available"}</p>
                        {p.city && <p>{p.city}</p>}
                        <div className="pharm-dist"><FiNavigation /> {distanceText(p.distance)}</div>
                        <div className="pharm-note"><FiAlertCircle /> Medicine availability not verified</div>
                        <div className="pharm-actions">
                          <a className="btn btn-primary btn-sm" href={dirUrl} target="_blank" rel="noopener noreferrer"><FiNavigation /> Directions</a>
                          <a className="btn btn-ghost btn-sm" href={mapUrl} target="_blank" rel="noopener noreferrer"><FiMap /> View Map</a>
                          {p.phone && <a className="btn btn-ghost btn-sm" href={`tel:${p.phone}`}><FiPhone /> Call</a>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}

export default function MedicineDetails() {
  const { name } = useParams();
  const [params] = useSearchParams();
  const type = params.get("type") === "alternative" ? "alternative" : "original";
  const { data, loading, error, reload } = useFetch(() => medicineApi.details(name, type), [name, type]);

  if (loading) return <div className="container"><PageLoader /></div>;
  if (error) {
    return (
      <div className="container">
        {error.status === 404 ? (
          <EmptyState icon={FiSearch} title="Medicine not found!" text="We couldn't find that medicine in the MEDICARE database."
            action={<Link className="btn btn-primary" to="/medicare/medicines/search">Search medicines</Link>} />
        ) : <ErrorState error={error} onRetry={reload} />}
      </div>
    );
  }

  return <Details data={data} />;
}

function Details({ data }) {
  const m = data.original;
  const ph = usePharmacies(m.name);
  const isAlt = data.type === "alternative";
  const sideEffects = (m.side_effects || "").split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/medicare">MEDICARE</Link><FiChevronRight /><span>Medicine Details</span>
      </nav>

      <header className="details-head fade-up">
        <span className={`badge ${isAlt ? "badge-violet" : "badge-blue"}`}><FaPills /> {isAlt ? "Alternative Medicine" : "Original Medicine"}</span>
        <h1>{m.name}</h1>
        <p className="muted">Manufactured by <strong style={{ color: "var(--text)" }}>{m.manufacturer_name || "N/A"}</strong></p>
      </header>

      <AskAI name={m.name} />

      <div className="details-grid">
        <div className="card fade-up">
          <div className="info-title"><FiInfo /> Medicine Information</div>
          <div className="comp-box">
            <div className="label">Composition</div>
            <div className="value">{m.short_composition1 || "Not available"}{m.short_composition2 && ` + ${m.short_composition2}`}</div>
          </div>
          {m.medicine_desc && <div className="desc"><h2>Description</h2><p>{m.medicine_desc}</p></div>}
          {sideEffects.length > 0 && (
            <div className="side-box">
              <h3><FiAlertTriangle /> Side Effects</h3>
              <div className="chips">{sideEffects.map((e, i) => <span className="chip" key={i}><FiAlertCircle /> {e}</span>)}</div>
            </div>
          )}
        </div>

        <aside className="card price-card fade-up">
          <span className="eyebrow">Medicine Price</span>
          <div className="big">{m.price ? formatPrice(m.price) : "₹N/A"}</div>
          <p className="muted">{m.manufacturer_name || "Manufacturer not available"}</p>
          <div className="kv"><span>Type</span><strong>{isAlt ? "Alternative" : "Original"}</strong></div>
          <div className="kv"><span>Pack Size</span><strong>{m.pack_size_label || "N/A"}</strong></div>
          <div className="kv"><span>Composition</span><strong>{m.short_composition1 || "N/A"}</strong></div>
          <PharmacyButton ph={ph} />
        </aside>
      </div>

      <PharmacyResults ph={ph} medicine={m.name} />
    </div>
  );
}
