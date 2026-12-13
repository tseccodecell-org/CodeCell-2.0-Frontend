"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import HoverGridCanvas from "./HoverGridCanvas";
import VariableProximity, { ProximityLine } from "./VariableProximity";
import styles from "./hero.module.css";

const heroPhrases = [
  "Built together.",
  "Brought to life.",
  "Coded together.",
  "Built by you.",
];

const heroPhotos = [
  {
    src: "/Tsec_hacks/IMG_0645.webp",
    alt: "The CodeCell team together at TSEC Hacks",
  },
  {
    src: "/Tsec_hacks/IMG_0353.webp",
    alt: "The illuminated TSEC Hacks venue",
  },
  {
    src: "/Tsec_hacks/IMG_0375.webp",
    alt: "TSEC Hacks night installation",
  },
  {
    src: "/Tsec_hacks/IMG_0503.webp",
    alt: "Teams collaborating during TSEC Hacks",
  },
  {
    src: "/Tsec_hacks/IMG_0612.webp",
    alt: "Builders hacking through the night at TSEC Hacks",
  },
  {
    src: "/Tsec_hacks/IMG_0615.webp",
    alt: "TSEC Hacks mentoring and build session",
  },
  {
    src: "/Tsec_hacks/IMG_0525.webp",
    alt: "Developers showcasing prototypes at TSEC Hacks",
  },
];

type HeroProps = {
  challengeHref: string;
  isAuthenticated: boolean;
};

export default function LandingHero({
  challengeHref,
  isAuthenticated,
}: HeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % heroPhrases.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const activePhrase = reducedMotion ? heroPhrases[0] : heroPhrases[phraseIndex];

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      className={styles.hero}
      aria-labelledby="hero-heading"
    >
      <div className={styles.gridBg} aria-hidden="true" />
      <HoverGridCanvas />
      <div className={styles.spotlight} aria-hidden="true" />
      <div className={styles.backlight} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <VariableProximity id="hero-heading" label={`Big ideas. ${activePhrase}`} surfaceRef={heroRef}>
            <ProximityLine text="Big ideas." />
            <span className={styles.phraseViewport}>
              <AnimatePresence initial={false}>
                <motion.span
                  key={activePhrase}
                  className={styles.phraseText}
                  initial={reducedMotion ? false : { y: 26, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reducedMotion ? undefined : { y: -26, opacity: 0 }}
                  transition={{
                    duration: 0.9,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <ProximityLine text={activePhrase} />
                </motion.span>
              </AnimatePresence>
            </span>
          </VariableProximity>
          <p className={styles.description}>
            A community for curious minds and ambitious builders. Learn by
            doing, find your people, and turn your next what if into something
            real.
          </p>
          <div className={styles.actions}>
            <Link href="/events/tsec-hacks" className={`${styles.primary} cursor-target`}>
              Explore TSEC Hacks <ArrowUpRight size={18} />
            </Link>
            <Link href={challengeHref} className={`${styles.secondary} cursor-target`}>
              {isAuthenticated ? "Your timeline" : "Weekly challenges"}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>

        <div className={styles.visual}>
          <div className={styles.eventPoster}>
            <div className={styles.posterTopLine} aria-hidden="true" />
            <div className={styles.posterCarousel}>
              <div className={styles.carouselTrack}>
                {[0, 1].map((copy) => (
                  <div
                    key={copy}
                    className={styles.carouselGroup}
                    aria-hidden={copy === 1 ? true : undefined}
                  >
                    {heroPhotos.map((photo, index) => (
                      <div className={styles.carouselSlide} key={`${copy}-${photo.src}`}>
                        <Image
                          src={photo.src}
                          alt={copy === 1 ? "" : photo.alt}
                          fill
                          sizes="(max-width: 600px) 88vw, 480px"
                          priority={copy === 0 && index < 2}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.posterInfo}>
              <div>
                <h2>
                  TSEC <span>HACKS</span>
                </h2>
                <p>Your idea. Your team. Your next big build.</p>
              </div>
              <div className={styles.duration}>
                <strong>24</strong>
                <span>HOURS</span>
              </div>
            </div>
            <div className={styles.posterFooter}>
              <span>Make something worth staying up for.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
