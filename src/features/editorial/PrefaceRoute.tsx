import { useEffect, useRef } from "react";
import gsap from "gsap";
import placeholders from "../../content/book-placeholders.json";

type Entry = { title: string; page: string };
const entries: Entry[] = placeholders.insidePages.flatMap((page) =>
  "entries" in page && page.entries ? page.entries : [],
);
// Foreword and chapters 1–7 on the left, 8–14 on the right.
const columns = [entries.slice(0, 8), entries.slice(8)];

/** The chapter index drawn as a route: it holds on screen while the line travels. */
export default function PrefaceRoute({
  reduced,
  onRead,
}: {
  reduced: boolean;
  onRead: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const stops = [
      ...element.querySelectorAll<HTMLElement>(".ed-route-column li"),
    ];
    let last = -1;
    const update = () => {
      const box = element.getBoundingClientRect();
      const lead = box.height - innerHeight;
      const start = innerHeight * 0.4;
      const progress = reduced
        ? 1
        : Math.min(1, Math.max(0, (start - box.top) / (start + lead * 0.85)));
      const reached = Math.round(progress * stops.length);
      if (reached === last) return;
      last = reached;
      element.style.setProperty("--route", String(progress));
      stops.forEach((stop, index) => {
        stop.dataset.state =
          index >= reached
            ? "ahead"
            : index === reached - 1 && reached < stops.length
              ? "current"
              : "reached";
      });
    };
    update();
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [reduced]);
  return (
    <div className="ed-route" ref={root}>
      <div className="ed-route-stage">
        <p className="ed-kicker">04 / THE PREFACE</p>
        <h2 id="preface-title">
          There is a geography
          <br />
          to <em>every life.</em>
        </h2>
        <ol className="ed-route-list" aria-label="Contents">
          {columns.map((column, c) => (
            <li className="ed-route-column" key={c}>
              <ol>
                {column.map((entry) => (
                  <li key={entry.title}>
                    <span>{entry.title}</span>
                    <span>{entry.page}</span>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
        <button className="ed-text-button" onClick={onRead}>
          Read the full Preface <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  );
}
