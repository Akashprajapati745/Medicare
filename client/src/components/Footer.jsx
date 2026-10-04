import { Link } from "react-router-dom";
import { FaHeartPulse } from "react-icons/fa6";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/medicare" className="brand">
              <span className="brand-mark"><FaHeartPulse /></span> MEDICARE
            </Link>
            <p>Smarter medicine discovery, built for better understanding.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <div className="footer-links">
              <Link to="/medicare">Home</Link>
              <Link to="/medicare/medicines/search">Search Medicine</Link>
              <Link to="/medicare/medical-shop/register">Medical Shop</Link>
              <Link to="/medicare#features">About</Link>
            </div>
          </div>
          <div>
            <h4>MEDICARE</h4>
            <div className="footer-links">
              <span>© 2026 MEDICARE</span>
              <span>Academic Major Project</span>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Information on this site is not a substitute for professional medical advice.</span>
        </div>
      </div>
    </footer>
  );
}
