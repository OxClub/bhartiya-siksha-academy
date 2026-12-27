import React from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, UserRound, GraduationCap } from "lucide-react";
import { useAuth } from "../lib/AuthContext";

export function Header() {
  const [open, setOpen] = React.useState(false);
  const { user } = useAuth();
  return <header className="header">
    <div className="container nav-wrap">
      <Link to="/" className="brand">
        <img className="brand-logo" src="/academy-logo.png" alt="Bhartiya Siksha Academy logo"/>
        <span><b>Bhartiya Siksha Academy</b><small>॥ विद्या ददाति विनयं ॥</small></span>
      </Link>
      <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
      <nav className={open ? "nav-links open" : "nav-links"}>
        <NavLink to="/courses">Courses</NavLink>
        <a href="/#classes">Classes</a>
        <a href="/#exams">JEE & NEET</a>
        <NavLink to="/about">About</NavLink>
        <NavLink to="/contact">Contact</NavLink>
        {user ? <Link className="nav-cta" to="/dashboard"><UserRound size={16}/> My Account</Link> : <Link className="nav-cta" to="/login">Login / Sign up</Link>}
      </nav>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="footer">
    <div className="container footer-grid">
      <div><Link to="/" className="brand footer-brand"><img className="brand-logo" src="/academy-logo.png" alt="Bhartiya Siksha Academy logo"/><span><b>Bhartiya Siksha Academy</b><small>KNOWLEDGE • DISCIPLINE • EXCELLENCE</small></span></Link><p>Learning that builds knowledge, confidence and character.</p></div>
      <div><h4>Explore</h4><Link to="/courses">All courses</Link><a href="/#classes">School classes</a><a href="/#exams">JEE & NEET</a></div>
      <div><h4>Academy</h4><Link to="/about">About us</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy policy</Link></div>
      <div><h4>Contact</h4><a href="mailto:bhartiyasikshaacademy@gmail.com">bhartiyasikshaacademy@gmail.com</a><a href="tel:+917982513144">+91 79825 13144</a><a href="tel:+918287879521">+91 82878 79521</a></div>
    </div>
    <div className="container copyright">© {new Date().getFullYear()} Bhartiya Siksha Academy. All rights reserved.</div>
  </footer>;
}
