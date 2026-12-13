import { useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import VariableProximity, { ProximityLine } from "./VariableProximity";

function Headline({ phrase = "Built together." }: { phrase?: string }) {
  const surface = useRef<HTMLElement>(null);
  return (
    <section ref={surface} data-testid="hero">
      <VariableProximity id="heading" label={`Big ideas. ${phrase}`} surfaceRef={surface}>
        <ProximityLine text="Big ideas." />
        <ProximityLine key={phrase} text={phrase} />
      </VariableProximity>
    </section>
  );
}

const fonts = Object.assign(new EventTarget(), { load: vi.fn() });
let fineHover: EventTarget & { matches: boolean };
let reducedMotion: EventTarget & { matches: boolean };
let frames: Map<number, FrameRequestCallback>;
let time: number;

beforeEach(() => {
  fineHover = Object.assign(new EventTarget(), { matches: true });
  reducedMotion = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", (query: string) =>
    query.includes("reduced-motion") ? reducedMotion : fineHover,
  );
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  fonts.load.mockResolvedValue([{}]);

  const createRange = document.createRange.bind(document);
  vi.spyOn(document, "createRange").mockImplementation(() => {
    const range = createRange();
    range.getBoundingClientRect = () => new DOMRect(range.startOffset * 10, 0, 10, 50);
    return range;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 50));

  time = 0;
  frames = new Map();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (pending: number) => frames.delete(pending));
});

afterEach(() => {
  Reflect.deleteProperty(document, "fonts");
});

function advanceFrames() {
  for (let i = 0; i < 100 && frames.size; i += 1) {
    time += 16;
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(time));
  }
}

function movePointer(x: number, pointerType = "mouse") {
  fireEvent.pointerMove(screen.getByTestId("hero"), { pointerType, clientX: x, clientY: 25 });
}

it("interpolates on a shared frame, reaches 900 at the glyph center, and restores original text on exit", async () => {
  const { container } = render(<Headline />);
  await act(async () => {});
  advanceFrames();
  const source = screen.getByText("Big ideas.");
  const glyphs = container.querySelectorAll<HTMLElement>("[data-proximity-overlay] span");

  expect(source).not.toHaveAttribute("data-proximity-replaced");
  expect(glyphs[0]).toHaveStyle({ left: "0px" });
  expect(glyphs[1]).toHaveStyle({ left: "10px" });
  expect(glyphs[1].style.getPropertyValue("--proximity-gradient-width")).toBe("200px");
  expect(glyphs[1].style.getPropertyValue("--proximity-gradient-offset")).toBe("-10px");

  for (const [x, weight] of [[85, 750], [43, 850]]) {
    movePointer(x);
    advanceFrames();
    const actual = Number(glyphs[0].style.fontVariationSettings.split(" ").at(-1));
    expect(Math.abs(actual - weight)).toBeLessThan(3);
  }

  movePointer(5);
  movePointer(35);
  movePointer(5);
  expect(frames.size).toBe(1);
  advanceFrames();
  expect(glyphs[0].style.fontVariationSettings).toBe('"wght" 900');
  expect(glyphs[1]).toHaveStyle({ left: "10px" });
  expect(source).toHaveAttribute("data-proximity-replaced");
  expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(2);
  expect(screen.getByRole("heading")).toHaveAccessibleName(/Big ideas\. Built together\./);
  expect(frames.size).toBe(0);

  fireEvent.pointerCancel(screen.getByTestId("hero"));
  advanceFrames();
  expect(source).not.toHaveAttribute("data-proximity-replaced");
  expect(frames.size).toBe(0);

  fireEvent(window, new Event("resize"));
  advanceFrames();
  expect(glyphs[0]).not.toBeInTheDocument();
  expect(container.querySelector("[data-proximity-overlay] span")).toHaveStyle({ left: "0px" });
});

it("refreshes the rotating phrase and removes animation work when reduced motion changes", async () => {
  const { rerender, unmount, container } = render(<Headline />);
  await act(async () => {});
  advanceFrames();
  const outgoing = container.querySelectorAll("[data-proximity-overlay]")[1];

  await act(async () => rerender(<Headline phrase="Brought to life." />));
  movePointer(5);
  advanceFrames();

  expect(outgoing).not.toBeInTheDocument();
  expect(screen.getByText("Brought to life.")).toHaveAttribute("data-proximity-replaced");
  expect(container.querySelectorAll("[data-proximity-overlay]")[1]).toHaveTextContent("Broughttolife.");

  reducedMotion.matches = true;
  act(() => { reducedMotion.dispatchEvent(new Event("change")); });
  expect(screen.getByText("Brought to life.")).not.toHaveAttribute("data-proximity-replaced");
  expect(container.querySelectorAll("[data-proximity-overlay] span")).toHaveLength(0);
  expect(frames.size).toBe(0);

  reducedMotion.matches = false;
  await act(async () => { reducedMotion.dispatchEvent(new Event("change")); });
  expect(frames.size).toBe(1);
  unmount();
  expect(frames.size).toBe(0);
});

it("keeps static text for coarse pointers, touch input, and failed font loading", async () => {
  fineHover.matches = false;
  render(<Headline />);
  movePointer(5, "touch");
  expect(frames.size).toBe(0);

  fineHover.matches = true;
  fonts.load.mockRejectedValueOnce(new Error("Font unavailable"));
  await act(async () => { fineHover.dispatchEvent(new Event("change")); });
  movePointer(5);
  expect(screen.getByText("Big ideas.")).not.toHaveAttribute("data-proximity-replaced");
  expect(frames.size).toBe(0);
});
