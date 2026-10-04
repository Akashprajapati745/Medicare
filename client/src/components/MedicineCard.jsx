import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { FaPills } from "react-icons/fa";
import { compositionText, formatPrice } from "../utils/format";

export default function MedicineCard({ medicine, index, type, delay = 0 }) {
  const query = type ? `?type=${type}` : "";
  return (
    <article className="card card-hover med-item fade-up" style={{ animationDelay: `${Math.min(delay, 10) * 40}ms` }}>
      <span className="num">{String(index + 1).padStart(2, "0")}</span>
      <div className="icon-box">
        <FaPills />
      </div>
      <h3>{medicine.name}</h3>
      <p className="comp">{compositionText(medicine)}</p>
      <div className="meta">
        <span className="price">{formatPrice(medicine.price)}</span>
        <span className="maker" title={medicine.manufacturer_name || ""}>
          {medicine.manufacturer_name || "Manufacturer not available"}
        </span>
      </div>
      <Link to={`/medicare/medicines/${encodeURIComponent(medicine.name)}${query}`} className="btn btn-soft btn-block">
        View Medicine <FiArrowRight />
      </Link>
    </article>
  );
}
