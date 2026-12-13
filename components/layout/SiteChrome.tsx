"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import FooterWrapper from "@/components/layout/FooterWrapper";
import InteractiveGrid from "@/components/layout/InteractiveGrid";
import AccountStatusBanner from "@/components/layout/AccountStatusBanner";
import NotificationPopup from "@/components/layout/NotificationPopup";
import RegistrationGate from "@/components/layout/RegistrationGate";
import TargetCursor from "@/components/layout/TargetCursor";
import { LandingFooter } from "@/components/landing/LandingChrome";

const BARE_ROUTES = ["/events/weekly-challenges/solve", "/events/finale/workspace"];
const IMMERSIVE_ROUTES = ["/events/finale/contest"];
const CURSOR_EXCLUDED_ROUTES = [
  ...BARE_ROUTES,
  ...IMMERSIVE_ROUTES,
  "/events/finale/templates",
  "/register",
  "/events/finale/internship",
];

function matchesRoutePrefix(pathname: string | null, prefix: string): boolean {
  if (!pathname) return false;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export default function SiteChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const bare = BARE_ROUTES.some((route) => matchesRoutePrefix(pathname, route));
  const immersive = IMMERSIVE_ROUTES.some((route) => matchesRoutePrefix(pathname, route));
  const cursorExcluded = CURSOR_EXCLUDED_ROUTES.some((route) =>
    matchesRoutePrefix(pathname, route)
  );

  let chrome: React.ReactNode;

  if (pathname === "/") {
    chrome = (
      <div className="min-h-screen">
        <Navbar />
        <AccountStatusBanner />
        <NotificationPopup />
        <main id="main-content">{children}</main>
        <LandingFooter />
      </div>
    );
  } else if (bare) {
    chrome = (
      <div className="flex h-screen flex-col">
        <AccountStatusBanner compact />
        <NotificationPopup />
        <main className="relative z-10 min-h-0 flex-1">{children}</main>
      </div>
    );
  } else if (immersive) {
    chrome = (
      <>
        <AccountStatusBanner compact />
        <NotificationPopup />
        <main className="relative z-10 min-h-screen">{children}</main>
      </>
    );
  } else {
    chrome = (
      <>
        <InteractiveGrid />
        <Navbar />
        <AccountStatusBanner />
        <NotificationPopup />
        <main className="relative z-10 min-h-screen">{children}</main>
        <FooterWrapper />
      </>
    );
  }

  return (
    <>
      {!cursorExcluded && (
        <TargetCursor
          targetSelector=".cursor-target"
          cursorColor="var(--color-lime, #E8FF00)"
          size={28}
          cornerSize={8}
          thickness={1.5}
          dotSize={3}
          spinDuration={4}
          hoverDuration={0.2}
          padding={5}
          parallaxOn={true}
          clickEffect={true}
          matchRadius={true}
          hideDefaultCursor={true}
          showLabel={false}
          blendMode="normal"
        />
      )}
      <RegistrationGate>{chrome}</RegistrationGate>
    </>
  );
}
