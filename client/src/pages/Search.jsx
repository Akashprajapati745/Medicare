import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FiSearch, FiX, FiStar, FiArrowRight } from "react-icons/fi";
import { FaPills, FaCodeCompare, FaFlask } from "react-icons/fa6";
import { medicineApi } from "../services/medicareApi";
import useFetch from "../hooks/useFetch";
import useDebounce from "../hooks/useDebounce";
import MedicineCard from "../components/MedicineCard";
import { EmptyState, ErrorState, SkeletonCards, Spinner } from "../components/ui/Feedback";
import { compositionText, formatPrice } from "../utils/format";

function SearchBox({ initial }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const typed = useRef(false);
  const debounced = useDebounce(value.trim(), 300);

  useEffect(() => setValue(initial), [initial]);

  // autocomplete (same endpoint + 300ms debounce as the original)
  useEffect(() => {
    if (!typed.current) return;
    if (!debounced) { setItems([]); setOpen(false); return; }
    const ctrl = new AbortController();
    setBusy(true); setFailed(false); setOpen(true);
    medicineApi.suggestions(debounced, ctrl.signal)
      .then((d) => { setItems(Array.isArray(d) ? d : []); setActive(-1); })
      .catch((e) => { if (e.name !== "CanceledError" && e.code !== "ERR_CANCELED") { setItems([]); setFailed(true); } })
      .finally(() => setBusy(false));
    return () => ctrl.abort();
  }, [debounced]);

  useEffect(() => {
    const close = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (name) => {
    setOpen(false);
    typed.current = false;
    navigate(`/medicare/medicines/search?q=${encodeURIComponent(name)}`);
  };

  const submit = (e) => {
    e.preventDefault();
    const name = active >= 0 && items[active] ? items[active].name : value.trim();
    if (name) go(name);
  };

  const onKey = (e) => {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
    if (e.key === "Escape") setOpen(false);
  };

  return (
    <div className="search-wrap" ref={wrapRef}>
      <form className="search-form" onSubmit={submit} role="search">
        <FiSearch className="ic" />
        <input
          value={value}
          autoComplete="off"
          placeholder="Search medicine..."
          aria-label="Search medicine"
          aria-autocomplete="list"
          aria-expanded={open}
          onChange={(e) => { typed.current = true; setValue(e.target.value); }}
          onFocus={() => items.length && setOpen(true)}
          onKeyDown={onKey}
          autoFocus={!initial}
        />
        {value && (
          <button type="button" className="clear-btn" aria-label="Clear" onClick={() => { setValue(""); setItems([]); setOpen(false); }}>
            <FiX />
          </button>
        )}
        <button type="submit" className="btn btn-primary"><FiSearch /> <span>Search</span></button>
      </form>

      {open && (
        <div className="suggestions" role="listbox">
          {busy && !items.length && <div className="sug-state"><Spinner /> Searching…</div>}
          {failed && <div className="sug-state">Couldn't load suggestions. You can still press Search.</div>}
          {!busy && !failed && !items.length && <div className="sug-state">No suggestions found.</div>}
          {items.map((m, i) => (
            <button type="button" role="option" aria-selected={i === active} key={m.name} className={`sug-item ${i === active ? "active" : ""}`} onClick={() => go(m.name)}>
              <FaPills /> <span>{m.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Search() {
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim();
  const type = params.get("type") === "alternative" ? "alternative" : "original";
  const { data, loading, error, reload } = useFetch(() => (q ? medicineApi.search(q, type) : Promise.resolve(null)), [q, type]);

  const original = data?.original;
  const alternatives = data?.alternatives || [];
  const medicines = data?.medicines || [];
  const enc = encodeURIComponent(q);

  return (
    <div className="container">
      <div className="search-hero fade-up">
        <span className="eyebrow">Medicine Search</span>
        <h1>Find your <span className="grad">medicine</span></h1>
        <p>Search medicines, check their composition and discover matching alternatives.</p>
      </div>

      <SearchBox initial={q} />

      {!q ? (
        <EmptyState icon={FiSearch} title="Search for a medicine" text="Enter a medicine name above to find its information and alternatives." />
      ) : loading ? (
        <SkeletonCards count={6} grid />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Unable to search right now" />
      ) : (
        <div className="fade-up">
          <div className="results-head">
            <h2>Search Results for <span>"{q}"</span></h2>
            {original && <span className="badge badge-green">Medicine Found</span>}
          </div>

          {!medicines.length && (

            <div className="segmented" role="tablist">
              <Link to={`/medicare/medicines/search?q=${enc}&type=original`} className={type !== "alternative" ? "active" : ""}><FaPills /> Original</Link>
              <Link to={`/medicare/medicines/search?q=${enc}&type=alternative`} className={type === "alternative" ? "active" : ""}><FaCodeCompare /> Alternatives</Link>
            </div>
          )}

          {!original && medicines.length > 0 && (
            <>
              <p className="muted">{medicines.length} medicines found</p>
              <div className="med-grid">
                {medicines.map((m, i) => <MedicineCard key={m._id} medicine={m} index={i} delay={i} />)}
              </div>
            </>
          )}

          {!original && !medicines.length && type !== "alternative" && (
            <EmptyState icon={FaPills} title="No medicines found" text={`We couldn't find any medicine matching "${q}". Check the spelling or try a shorter name.`} />
          )}

          {original && type !== "alternative" && (
            <section className="card original-card">
              <span className="badge badge-blue"><FiStar /> Original Medicine</span>
              <h3>{original.name}</h3>
              <p className="muted"><FaFlask /> {compositionText(original, "Composition not available")}</p>
              <div className="meta-row">
                <div><span>Manufacturer</span><strong>{original.manufacturer_name || "N/A"}</strong></div>
                <div><span>Price</span><strong className="price">{formatPrice(original.price)}</strong></div>
              </div>
              <Link to={`/medicare/medicines/${encodeURIComponent(original.name)}?type=original`} className="btn btn-primary">
                View Medicine <FiArrowRight />
              </Link>
            </section>
          )}

          {type === "alternative" && alternatives.length > 0 && (
            <>
              <p className="muted">{alternatives.length} alternatives found</p>
              <div className="med-grid">
                {alternatives.map((m, i) => <MedicineCard key={m._id} medicine={m} index={i} type="alternative" delay={i} />)}
              </div>
            </>
          )}

          {type === "alternative" && alternatives.length === 0 && medicines.length === 0 && (
            <EmptyState icon={FaPills} title="No alternatives found" text="We couldn't find alternative medicines with the same composition." />
          )}
        </div>
      )}
    </div>
  );
}
