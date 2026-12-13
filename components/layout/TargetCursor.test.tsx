import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import TargetCursor from "./TargetCursor";

const activeAttribute = "data-target-cursor-active";

function mediaQuery(matches: boolean) {
  return Object.assign(new EventTarget(), { matches });
}

let finePointer: ReturnType<typeof mediaQuery>;
let reducedMotion: ReturnType<typeof mediaQuery>;
let frames: Map<number, FrameRequestCallback>;

beforeEach(() => {
  finePointer = mediaQuery(true);
  reducedMotion = mediaQuery(false);
  vi.stubGlobal("matchMedia", (query: string) =>
    query.includes("prefers-reduced-motion") ? reducedMotion : finePointer
  );

  let nextId = 0;
  frames = new Map();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextId, callback);
    return nextId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
});

function overlay() {
  return document.body.querySelector<HTMLElement>(".target-cursor");
}

function tick(time = 16) {
  const queued = [...frames.values()];
  frames.clear();
  queued.forEach((frame) => frame(time));
}

it("gates the body portal on fine pointer and reduced motion, including live changes", () => {
  finePointer.matches = false;
  const removeFineListener = vi.spyOn(finePointer, "removeEventListener");
  const removeMotionListener = vi.spyOn(reducedMotion, "removeEventListener");
  const { container, unmount } = render(<TargetCursor />);
  expect(overlay()).toBeNull();

  finePointer.matches = true;
  act(() => { finePointer.dispatchEvent(new Event("change")); });
  expect(overlay()).toHaveAttribute("aria-hidden", "true");
  expect(overlay()?.parentElement).toBe(document.body);
  expect(container).toBeEmptyDOMElement();

  reducedMotion.matches = true;
  act(() => { reducedMotion.dispatchEvent(new Event("change")); });
  expect(overlay()).toBeNull();

  reducedMotion.matches = false;
  act(() => { reducedMotion.dispatchEvent(new Event("change")); });
  expect(overlay()).toBeInTheDocument();
  unmount();
  expect(overlay()).toBeNull();
  expect(removeFineListener).toHaveBeenCalledWith("change", expect.any(Function));
  expect(removeMotionListener).toHaveBeenCalledWith("change", expect.any(Function));
});

it("locks onto the closest target and releases it for a native cursor", () => {
  render(
    <>
      <TargetCursor excludeSelector=".keep-native" />
      <button className="cursor-target" data-cursor-label="Details">
        <span>Hover me</span>
      </button>
      <input aria-label="Search" />
      <div className="keep-native"><span>Native area</span></div>
      <button className="cursor-target" disabled>Disabled action</button>
      <p>Roam here</p>
    </>
  );
  const target = screen.getByRole("button", { name: "Hover me" });
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 120, 32));
  const child = screen.getByText("Hover me");

  fireEvent.pointerMove(child, { pointerType: "touch" });
  expect(frames.size).toBe(0);
  fireEvent.pointerMove(child, { pointerType: "mouse", clientX: 25, clientY: 15 });
  tick();
  expect(child).toHaveAttribute(activeAttribute);
  expect(overlay()?.querySelector(".target-cursor__label")).toHaveTextContent("Details");

  for (const excluded of [
    screen.getByRole("textbox", { name: "Search" }),
    screen.getByText("Native area"),
    screen.getByRole("button", { name: "Disabled action" }),
  ]) {
    fireEvent.pointerMove(excluded, { pointerType: "mouse" });
    expect(overlay()).toHaveStyle({ opacity: "0" });
    expect(document.querySelector(`[${activeAttribute}]`)).toBeNull();
    expect(frames.size).toBe(0);
  }

  const roam = screen.getByText("Roam here");
  fireEvent.pointerMove(roam, { pointerType: "mouse" });
  tick(32);
  expect(roam).toHaveAttribute(activeAttribute);
  expect(overlay()?.querySelector(".target-cursor__label")).toHaveStyle({ opacity: "0" });
});

it("suspends for a native modal opened without pointer movement and resumes after Escape", async () => {
  const { unmount } = render(
    <>
      <TargetCursor />
      <button>Open gallery</button>
      <dialog data-testid="gallery">Photo</dialog>
    </>
  );
  const opener = screen.getByRole("button", { name: "Open gallery" });
  const dialog = screen.getByTestId("gallery");
  const matches = dialog.matches.bind(dialog);
  vi.spyOn(dialog, "matches").mockImplementation((selector) =>
    selector === ":modal" ? dialog.hasAttribute("open") : matches(selector)
  );
  // jsdom does not provide layout hit testing.
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => opener,
  });

  try {
    fireEvent.pointerMove(opener, { pointerType: "mouse" });
    tick();
    expect(opener).toHaveAttribute(activeAttribute);

    dialog.setAttribute("open", "");
    await waitFor(() => expect(opener).not.toHaveAttribute(activeAttribute));
    expect(overlay()).toHaveStyle({ opacity: "0" });
    expect(frames.size).toBe(0);

    // Simulate the browser's cancel and close sequence for an Escape dismissal.
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    dialog.removeAttribute("open");
    fireEvent(dialog, new Event("close"));
    tick(32);
    expect(opener).toHaveAttribute(activeAttribute);
  } finally {
    unmount();
    Reflect.deleteProperty(document, "elementFromPoint");
  }
});

it("restores the native cursor and cancels animation on pointer cancellation and unmount", () => {
  const removeListener = vi.spyOn(window, "removeEventListener");
  const { rerender } = render(<><TargetCursor /><p key="surface">Hover here</p></>);
  const surface = screen.getByText("Hover here");

  fireEvent.pointerMove(surface, { pointerType: "mouse" });
  tick();
  expect(surface).toHaveAttribute(activeAttribute);
  expect(frames.size).toBe(1);
  fireEvent.pointerCancel(surface, { pointerType: "mouse" });
  expect(surface).not.toHaveAttribute(activeAttribute);
  expect(frames.size).toBe(0);

  fireEvent.pointerMove(surface, { pointerType: "mouse" });
  tick(32);
  rerender(<><p key="surface">Hover here</p></>);
  expect(overlay()).toBeNull();
  expect(screen.getByText("Hover here")).toBe(surface);
  expect(surface).not.toHaveAttribute(activeAttribute);
  expect(frames.size).toBe(0);
  expect(removeListener).toHaveBeenCalledWith("pointermove", expect.any(Function), { capture: true });
});
