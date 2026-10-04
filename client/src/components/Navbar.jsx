import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiSearch, FiMenu, FiX, FiUser, FiGrid, FiFileText, FiLogOut } from "react-icons/fi";
import { FaHeartPulse } from "react-icons/fa6";
import { MdStorefront } from "react-icons/md";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { userApi, shopApi } from "../services/medicareApi";

function UserMenu({ icon: Icon, name, email, items, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="dropdown" ref={ref}>
      <button className="menu-btn" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen((o) => !o)}>
        <FiMenu />
      </button>
      {open && (
        <div className="dropdown-panel">
          <div className="dd-profile">
            <div className="icon-box"><Icon /></div>
            <div>
              <strong>{name}</strong>
              <span>{email}</span>
            </div>
          </div>
          <div className="dd-divider" />
          {items.map((it) => (
            <Link key={it.to} to={it.to} className="dd-item">
              <it.icon /> {it.label}
            </Link>
          ))}
          <div className="dd-divider" />
          <button className="dd-item danger" onClick={onLogout}>
            <FiLogOut /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, shop, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);

  const logout = async (fn) => {
    try {
      const res = await fn();
      await refresh();
      toast.success(res.message || "Logged out successfully!");
      navigate("/medicare");
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
      <div className="container nav-inner">
        <Link to="/medicare" className="brand">
          <span className="brand-mark"><FaHeartPulse /></span>
          MEDICARE
        </Link>

        <div className="nav-search">
          <Link to="/medicare/medicines/search">
            <FiSearch /> Search medicines...
          </Link>
        </div>

        <button className="nav-burger" aria-label="Toggle navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)}>
          {mobileOpen ? <FiX /> : <FiMenu />}
        </button>

        <div className={`nav-right ${mobileOpen ? "open" : ""}`}>
          {user ? (
            <>
              <div className="mobile-only-links" style={{ display: "contents" }} />
              <UserMenu
                icon={FiUser}
                name={user.username}
                email={user.email}
                onLogout={() => logout(userApi.logout)}
                items={[
                  { to: "/medicare/user/dashboard", label: "Dashboard", icon: FiGrid },
                  { to: "/medicare/user/prescriptions", label: "My Prescriptions", icon: FiFileText }
                ]}
              />
            </>
          ) : shop ? (
            <UserMenu
              icon={MdStorefront}
              name={shop.shopName}
              email={shop.email}
              onLogout={() => logout(shopApi.logout)}
              items={[{ to: "/medicare/medical-shop/dashboard", label: "Dashboard", icon: FiGrid }]}
            />
          ) : (
            <>
              <NavLink to="/medicare/medical-shop/register" className="nav-link"><MdStorefront /> Register Shop</NavLink>
              <NavLink to="/medicare/medical-shop/login" className="nav-link">Shop Login</NavLink>
              <NavLink to="/medicare/user/login" className="nav-link">Login</NavLink>
              <Link to="/medicare/user/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
