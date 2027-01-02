import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { advance } from "@react-three/fiber";
import {
  chapterIds,
  makeKeyframes,
  samplePoseInto,
  type Chapter,
  type Pose,
  type Keyframe,
} from "./timeline";
import placeholders from "../../content/book-placeholders.json";
gsap.registerPlugin(ScrollTrigger);
const pageTurnCount = Math.ceil((placeholders.insidePages.length - 1) / 2);
const becomingTurns = Math.floor(pageTurnCount / 2);
export type EditorialMotion = {
  pose: Pose;
  page: number;
  chapter: Chapter;
  scroll: number;
  copyTop: number;
  progress: number;
};
const initial: Pose = {
  x: 0.035,
  y: -0.015,
  z: 0,
  scale: 1.16,
  rx: 0.05,
  ry: 0.38,
  rz: -0.27,
  open: 0,
};
export function useEditorialScroll(reduced: boolean, enabled: boolean) {
  const motion = useRef<EditorialMotion>({
    pose: initial,
    page: 0,
    chapter: "arrival",
    scroll: 0,
    copyTop: 0,
    progress: 0,
  });
  const [chapter, setChapter] = useState<Chapter>("arrival");
  useLayoutEffect(() => {
    if (!enabled) return;
    let active = true;
    let keys: Keyframe[] = [];
    const tops = {} as Record<Chapter, number>;
    const heights = {} as Record<Chapter, number>;
    let routeLead = 0;
    const update = () => {
      if (!active || !keys.length) return;
      const y = window.scrollY;
      let current: Chapter = "arrival";
      for (const id of chapterIds)
        if (y >= tops[id] - innerHeight * 0.35) current = id;
      const state = motion.current;
      const chapterChanged = state.chapter !== current;
      samplePoseInto(y, keys, state.pose);
      if (current === "becoming")
        state.page =
          Math.min(
            1,
            Math.max(
              0,
              (y - tops.becoming - heights.becoming * 0.1) /
                (heights.becoming * 0.55),
            ),
          ) * becomingTurns;
      else if (current === "preface")
        state.page =
          becomingTurns +
          Math.min(
            1,
            Math.max(
              0,
              (y -
                tops.preface -
                routeLead -
                (heights.preface - routeLead) * 0.26) /
                ((heights.preface - routeLead) * 0.51),
            ),
          ) *
            (pageTurnCount - becomingTurns);
      else state.page = 0;
      state.chapter = current;
      state.scroll = y;
      state.copyTop = tops.copy;
      state.progress = Math.max(
        0,
        Math.min(1, (y - tops[current]) / heights[current]),
      );
      if (chapterChanged) setChapter(current);
    };
    const measure = () => {
      for (const id of chapterIds) {
        const section = document.getElementById(id);
        if (!section) continue;
        tops[id] = section.getBoundingClientRect().top + window.scrollY;
        heights[id] = section.offsetHeight;
      }
      const route = document.querySelector<HTMLElement>(".ed-route");
      routeLead = route ? Math.max(0, route.offsetHeight - innerHeight) : 0;
      keys = makeKeyframes(tops, heights, innerWidth < 700, routeLead);
      update();
    };
    measure();
    ScrollTrigger.create({
      trigger: ".editorial-document",
      start: "top top",
      end: "bottom bottom",
    });
    const lenis = new Lenis({
      smoothWheel: !reduced,
      syncTouch: false,
      lerp: reduced ? 1 : 0.08,
      wheelMultiplier: 1,
      touchMultiplier: 1,
    });
    const ticker = (time: number) => {
      lenis.raf(time * 1000);
      ScrollTrigger.update();
      update();
      advance(time);
    };
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(ticker);
    void document.fonts.ready.then(() => {
      if (active) {
        measure();
        ScrollTrigger.refresh();
      }
    });
    window.addEventListener("resize", measure);
    return () => {
      active = false;
      gsap.ticker.remove(ticker);
      lenis.destroy();
      window.removeEventListener("resize", measure);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [enabled, reduced]);
  return { motion, chapter };
}
