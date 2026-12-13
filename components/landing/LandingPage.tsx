"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, X } from "lucide-react";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import LandingHero from "./LandingHero";
import styles from "./landing.module.css";

const photos = [
  "IMG_0645",
  "IMG_0353",
  "IMG_0375",
  "IMG_0453",
  "IMG_0503",
  "IMG_0519",
  "IMG_0525",
  "IMG_0612",
  "IMG_0615",
  "IMG_0621",
  "IMG_0632",
  "IMG_0262",
  "IMG_5793",
  "IMG_7415",
];
const sponsors = [
  ["github", "GitHub"],
  ["devfolio", "Devfolio"],
  ["appwrite", "Appwrite"],
  ["polygon", "Polygon"],
  ["postman", "Postman"],
  ["replit", "Replit"],
  ["ethindia", "ETHIndia"],
  ["foss", "FOSS United"],
  ["crosscope", "Crosscope"],
  ["hindustan", "Hindustan"],
  ["jdoodle", "JDoodle"],
  ["orkes", "Orkes"],
  ["patilkaki", "Patilkaki"],
  ["scrollconnect", "ScrollConnect"],
  ["smaaash", "Smaaash"],
  ["visionx", "VisionX"],
  ["wolfram-language-text-logo", "Wolfram Language"],
];


function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const challengeHref = isAuthenticated
    ? "/events/weekly-challenges/timeline"
    : "/events/weekly-challenges";
  const galleryOpen = galleryIndex !== null;

  useEffect(() => {
    if (!galleryOpen) return;
    const dialog = modal.current;
    previousFocus.current = document.activeElement as HTMLElement;
    dialog?.showModal();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight")
        setGalleryIndex((i) => (i === null ? null : (i + 1) % photos.length));
      if (event.key === "ArrowLeft")
        setGalleryIndex((i) =>
          i === null ? null : (i - 1 + photos.length) % photos.length,
        );
    }
    window.addEventListener("keydown", onKey);
    return () => {
      dialog?.close();
      document.body.style.overflow = oldOverflow;
      window.removeEventListener("keydown", onKey);
      previousFocus.current?.focus();
    };
  }, [galleryOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.landing}>
        <LandingHero
          challengeHref={challengeHref}
          isAuthenticated={isAuthenticated}
        />

        <section
          id="community"
          className={styles.community}
          aria-labelledby="community-heading"
        >
          <Reveal className={styles.communityIntro}>
            <div>
              <span className={styles.eyebrow}>THE PEOPLE BEHIND THE CODE</span>
              <h2 id="community-heading">
                Good ideas start
                <br />
                with <em>great company.</em>
              </h2>
            </div>
            <div className={styles.communityDescription}>
              <p>
                Your first line of code or your next big build. There&apos;s a
                place for you here.
              </p>
              <p>
                We&apos;re the student-led coding committee at Thadomal Shahani
                Engineering College. Through hackathons, hands-on workshops, and
                friendly competition, we learn by doing. Together.
              </p>
              <Link href="/about-us" className={styles.textLink}>
                Meet your people <ArrowUpRight size={18} />
              </Link>
            </div>
          </Reveal>
          <Reveal className={styles.stats}>
            {[
              ["38", "Committee members"],
              ["10+", "Events hosted"],
              ["20+", "Hackathons & seminars"],
              ["6,000+", "Registrations"],
            ].map(([value, label], index) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{
                  duration: 0.65,
                  delay: index * 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -4 }}
              >
                <strong>{value}</strong>
                <span>{label}</span>
              </motion.div>
            ))}
          </Reveal>
        </section>

        <section
          id="events"
          className={styles.events}
          aria-labelledby="events-heading"
        >
          <Reveal className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}>
                LESS WATCHING. MORE MAKING.
              </span>
              <h2 id="events-heading">Find your next challenge.</h2>
            </div>
            <p>
              Show up curious.
              <br />
              Leave with something you built.
            </p>
          </Reveal>
          <Reveal>
            <Link href="/events/tsec-hacks" className={`${styles.hackFeature} cursor-target`}>
              <div className={styles.hackCopy}>
                <span className={styles.hackBadge}>THE NEXT BIG THING</span>
                <h3>
                  TSEC
                  <br />
                  <span>HACKS</span>
                </h3>
                <p>
                  One idea. One team.
                  <br />
                  24 hours to make it happen.
                </p>
                <span className={styles.hackButton}>
                  Explore the hackathon <ArrowUpRight size={22} />
                </span>
                <div className={styles.hackMeta}>
                  <span>24-hour hackathon</span>
                  <span>Mumbai, India</span>
                </div>
              </div>
              <div className={styles.hackVisual}>
                <Image
                  src="/Tsec_hacks/IMG_0375.webp"
                  alt="A night at TSEC Hacks, with the illuminated event installation"
                  fill
                  sizes="(max-width: 580px) 88vw, 550px"
                />
                <div className={styles.hackVisualCaption}>
                  BUILD SOMETHING
                  <br />
                  WORTH STAYING UP FOR.
                </div>
                <ArrowUpRight
                  className={styles.hackCornerArrow}
                  size={48}
                  strokeWidth={1}
                />
              </div>
            </Link>
          </Reveal>
          <div className={styles.secondaryEvents}>
            <Reveal>
              <Link href={challengeHref} className={`${styles.challengeCard} cursor-target`}>
                <div className={styles.eventCardTop}>
                  <span className={styles.eyebrow}>
                    A LITTLE BETTER. EVERY WEEK.
                  </span>
                  <ArrowUpRight size={25} />
                </div>
                <div className={styles.challengeArt} aria-hidden="true">
                  {[28, 48, 38, 66, 55, 84, 72, 100].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </div>
                <div>
                  <h3>Weekly challenges</h3>
                  <p>
                    Sharpen your skills. Climb the leaderboard.
                    <br />
                    Make problem solving a habit.
                  </p>
                </div>
                <span className={styles.eventCardLink}>
                  {isAuthenticated
                    ? "Go to your timeline"
                    : "Take the challenge"}
                  <ArrowRight size={18} />
                </span>
              </Link>
            </Reveal>
            <Reveal>
              <Link href="/events/mini-event" className={`${styles.workshopCard} cursor-target`}>
                <div className={styles.eventCardTop}>
                  <span className={styles.eyebrow}>
                    SMALL SESSIONS. BIG POSSIBILITIES.
                  </span>
                  <ArrowUpRight size={25} />
                </div>
                <div className={styles.workshopArt} aria-hidden="true">
                  <div />
                  <div />
                  <div />
                  <Plus size={50} strokeWidth={1} />
                </div>
                <div>
                  <h3>Learn by building</h3>
                  <p>
                    Fresh perspectives, hands-on learning,
                    <br />
                    and a reason to try something new.
                  </p>
                </div>
                <span className={styles.eventCardLink}>
                  Explore our mini event <ArrowRight size={18} />
                </span>
              </Link>
            </Reveal>
          </div>
        </section>

        <section
          className={styles.gallerySection}
          aria-labelledby="gallery-heading"
        >
          <Reveal className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}>
                THIS IS WHAT SHOWING UP LOOKS LIKE
              </span>
              <h2 id="gallery-heading">You had to be there.</h2>
            </div>
            <div className={styles.galleryControls}>
              <button
                className="cursor-target"
                aria-label="Previous event photos"
                onClick={() =>
                  gallery.current?.scrollBy({
                    left: -480,
                    behavior: "smooth",
                  })
                }
              >
                <ArrowLeft size={20} />
              </button>
              <button
                className="cursor-target"
                aria-label="Next event photos"
                onClick={() =>
                  gallery.current?.scrollBy({
                    left: 480,
                    behavior: "smooth",
                  })
                }
              >
                <ArrowRight size={20} />
              </button>
            </div>
          </Reveal>
          <div className={styles.galleryTrack} ref={gallery}>
            {photos.map((photo, i) => (
              <button
                className={`${styles.galleryPhoto} cursor-target`}
                key={photo}
                onClick={() => setGalleryIndex(i)}
                aria-label={`Open TSEC Hacks photo ${i + 1} of ${photos.length}`}
              >
                <Image
                  src={`/Tsec_hacks/${photo}.webp`}
                  alt={
                    i === 0
                      ? "The CodeCell community together at TSEC Hacks"
                      : `A moment from TSEC Hacks, photo ${i + 1}`
                  }
                  fill
                  sizes="(max-width: 600px) 82vw, 450px"
                />
                <span className={styles.photoOverlay}>
                  <span>
                    {i === 0
                      ? "The people make it."
                      : "TSEC Hacks, in the frame."}
                  </span>
                  <Plus size={22} />
                </span>
              </button>
            ))}
          </div>
          <div className={styles.galleryNote}>
            <span>Late nights. New friends. The occasional breakthrough.</span>
            <span>TSEC Hacks photo archive</span>
          </div>
        </section>

        <section className={styles.partners} aria-labelledby="partners-heading">
          <Reveal>
            <span className={styles.eyebrow}>
              GOOD COMPANY, IN EVERY SENSE.
            </span>
            <h2 id="partners-heading">Backed by the best.</h2>
            <p>A few of the partners who have helped us make it happen.</p>
          </Reveal>
          <div className={styles.sponsorWindow}>
            <div className={styles.sponsorTrack}>
              {[0, 1].map((copy) => (
                <div
                  className={styles.sponsorGroup}
                  key={copy}
                  aria-hidden={copy === 1 ? true : undefined}
                >
                  {sponsors.map(([file, name]) => (
                    <div className={styles.sponsorLogo} key={name}>
                      <Image
                        src={`/sponsors/${file}.png`}
                        alt={copy ? "" : name}
                        width={140}
                        height={64}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.finalCta}>
          <Reveal>
            <span className={styles.eyebrow}>
              YOUR NEXT CHAPTER STARTS WITH AN IDEA.
            </span>
            <h2>
              Bring the curiosity.
              <br />
              <span>We&apos;ll bring the people.</span>
            </h2>
            <Link href="/events/tsec-hacks" className={`${styles.finalButton} cursor-target`}>
              See you at TSEC Hacks <ArrowUpRight size={24} />
            </Link>
          </Reveal>
          <div className={styles.finalGhost} aria-hidden="true">
            CODECELL
          </div>
        </section>

        {galleryOpen && (
          <dialog
            ref={modal}
            className={styles.lightbox}
            aria-label="TSEC Hacks photo gallery"
            onCancel={() => setGalleryIndex(null)}
            onClick={(e) => {
              if (e.target === e.currentTarget) setGalleryIndex(null);
            }}
          >
            <div className={styles.lightboxTop}>
              <span>
                TSEC HACKS{" "}
                <span>
                  {galleryIndex + 1} / {photos.length}
                </span>
              </span>
              <button
                onClick={() => setGalleryIndex(null)}
                aria-label="Close photo gallery"
                autoFocus
              >
                <X size={24} />
              </button>
            </div>
            <div className={styles.lightboxImage}>
              <Image
                src={`/Tsec_hacks/${photos[galleryIndex]}.webp`}
                alt={`TSEC Hacks archive photo ${galleryIndex + 1}`}
                fill
                sizes="90vw"
              />
            </div>
            <div className={styles.lightboxBottom}>
              <button
                onClick={() =>
                  setGalleryIndex(
                    (galleryIndex - 1 + photos.length) % photos.length,
                  )
                }
                aria-label="Previous photo"
              >
                <ArrowLeft size={22} />
              </button>
              <span>A community worth being part of.</span>
              <button
                onClick={() =>
                  setGalleryIndex((galleryIndex + 1) % photos.length)
                }
                aria-label="Next photo"
              >
                <ArrowRight size={22} />
              </button>
            </div>
          </dialog>
        )}
      </div>
    </MotionConfig>
  );
}
