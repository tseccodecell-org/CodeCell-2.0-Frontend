"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Menu, X, Instagram, Youtube } from "lucide-react";
import AuthStatus from "@/components/layout/AuthStatus";
import PrivacyPolicyModal from "@/components/layout/PrivacyPolicyModal";
import styles from "./landing.module.css";

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className={styles.nav}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to content
      </a>
      <div className={styles.navInner}>
        <Link href="/" className={styles.brand} aria-label="TSEC CodeCell home">
          <Image src="/logo.png" alt="" width={38} height={42} priority />
          <span>
            TSEC<span>CODECELL</span>
          </span>
        </Link>
        <nav className={styles.desktopNav} aria-label="Main navigation">
          <a href="#community">The community</a>
          <a href="#events">Our events</a>
          <Link href="/about-us">Meet the team</Link>
        </nav>
        <div className={styles.navActions}>
          <div className={styles.navAuth}>
            <AuthStatus />
          </div>
          <Link className={styles.navCta} href="/events/tsec-hacks">
            TSEC Hacks <ArrowUpRight size={16} />
          </Link>
          <button
            ref={toggle}
            className={styles.menuToggle}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="landing-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="landing-menu"
          className={styles.mobileNav}
          aria-label="Mobile navigation"
        >
          <a href="#community" onClick={() => setOpen(false)}>
            The community <ArrowUpRight size={18} />
          </a>
          <a href="#events" onClick={() => setOpen(false)}>
            Our events <ArrowUpRight size={18} />
          </a>
          <Link href="/about-us">
            Meet the team <ArrowUpRight size={18} />
          </Link>
          <Link href="/events/weekly-challenges">
            Weekly challenges <ArrowUpRight size={18} />
          </Link>
          <Link href="/events/mini-event">
            Mini event <ArrowUpRight size={18} />
          </Link>
          <AuthStatus />
        </nav>
      )}
    </header>
  );
}

export function LandingFooter() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <Link href="/" className={`${styles.brand} cursor-target`}>
          <Image src="/logo.png" alt="" width={38} height={42} />
          <span>
            TSEC<span>CODECELL</span>
          </span>
        </Link>
        <p>
          A little curiosity can go a long way.
          <br />
          Let&apos;s see what we can build together.
        </p>
        <div className={styles.socialLinks}>
          <a
            href="https://www.instagram.com/tseccodecell/"
            target="_blank"
            rel="noreferrer"
            aria-label="CodeCell on Instagram"
            className="cursor-target"
          >
            <Instagram size={20} />
          </a>
          <a
            href="https://www.youtube.com/channel/UCPPF2ezbCXV10fROZRiobfg"
            target="_blank"
            rel="noreferrer"
            aria-label="CodeCell on YouTube"
            className="cursor-target"
          >
            <Youtube size={21} />
          </a>
        </div>
      </div>
      <div className={styles.footerBottom}>
        <span>© {new Date().getFullYear()} TSEC CodeCell</span>
        <div>
          <Link href="/events/weekly-challenges" className="cursor-target">Weekly challenges</Link>
          <Link href="/about-us" className="cursor-target">About us</Link>
          <button onClick={() => setPrivacyOpen(true)} className="cursor-target">Privacy policy</button>
          <Link href="/codeofconduct" className="cursor-target">Code of conduct</Link>
        </div>
        <span>Made of people. Powered by code.</span>
      </div>
      <PrivacyPolicyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />
    </footer>
  );
}
