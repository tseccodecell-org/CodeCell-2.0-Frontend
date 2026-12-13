import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import SiteChrome from "./SiteChrome";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("./Navbar", () => ({ default: () => null }));
vi.mock("./FooterWrapper", () => ({ default: () => null }));
vi.mock("./InteractiveGrid", () => ({ default: () => null }));
vi.mock("./AccountStatusBanner", () => ({ default: () => null }));
vi.mock("./NotificationPopup", () => ({ default: () => null }));
vi.mock("./RegistrationGate", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/landing/LandingChrome", () => ({ LandingFooter: () => null }));

function overlay() {
  return document.body.querySelector(".target-cursor");
}

beforeEach(() => {
  navigation.pathname = "/";
  vi.stubGlobal("matchMedia", (query: string) =>
    Object.assign(new EventTarget(), { matches: query.includes("pointer: fine") })
  );
});

it("keeps one cursor portal across supported client-side routes", () => {
  const view = <SiteChrome>Content</SiteChrome>;
  const { rerender } = render(view);
  const cursor = overlay();
  expect(cursor).toBeInTheDocument();

  for (const pathname of ["/about-us", "/events/weekly-challenges", "/register-info"]) {
    navigation.pathname = pathname;
    rerender(<SiteChrome>Content</SiteChrome>);
    expect(overlay()).toBe(cursor);
    expect(document.body.querySelectorAll(".target-cursor")).toHaveLength(1);
  }
});

it.each([
  "/events/weekly-challenges/solve",
  "/events/finale/workspace",
  "/events/finale/contest",
  "/events/finale/templates",
  "/register",
  "/events/finale/internship",
])("unmounts the cursor for %s and its nested routes", (prefix) => {
  const { rerender } = render(<SiteChrome>Content</SiteChrome>);
  const initial = overlay();
  expect(initial).toBeInTheDocument();

  for (const pathname of [prefix, `${prefix}/nested`]) {
    navigation.pathname = pathname;
    rerender(<SiteChrome>Content</SiteChrome>);
    expect(overlay()).toBeNull();
  }

  navigation.pathname = `${prefix}-preview`;
  rerender(<SiteChrome>Content</SiteChrome>);
  expect(overlay()).toBeInTheDocument();
  expect(overlay()).not.toBe(initial);
});
