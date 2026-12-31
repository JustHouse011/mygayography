import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
/** Opt-in chapter choreography. Native scrolling remains the default. */
export function useChapterTimeline(
  scope: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    if (!enabled || !scope.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-reveal]", {
        opacity: 0,
        y: 16,
        duration: 0.8,
        stagger: 0.12,
        scrollTrigger: {
          trigger: scope.current,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      });
    }, scope);
    return () => ctx.revert();
  }, [scope, enabled]);
}
