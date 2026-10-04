import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

export default function PageHeader({ eyebrow, title, text, back }) {
  return (
    <header className="page-header fade-up">
      {back && (
        <Link to={back.to} className="back-link">
          <FiArrowLeft /> {back.label}
        </Link>
      )}
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </header>
  );
}
