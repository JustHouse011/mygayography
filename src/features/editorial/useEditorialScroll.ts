import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  chapterIds,
  makeKeyframes,
  samplePose,
  type Chapter,
  type Pose,
  type Keyframe,
} from "./timeline";
gsap.registerPlugin(ScrollTrigger);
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
export function useEditorialScroll(reduced: boolean) {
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
    let active = true;
    let keys: Keyframe[] = [];
    const tops = {} as Record<Chapter, number>;
    const heights = {} as Record<Chapter, number>;
    const update = () => {
      if (!active || !keys.length) return;
      const y = window.scrollY;
      const current =
        chapterIds.filter((id) => y >= tops[id] - innerHeight * 0.35).at(-1) ??
        "arrival";
      const chapterPage = (chapter: Chapter, start: number, span: number) =>
        Math.min(1, Math.max(0, (y - tops[chapter] - start) / span));
      motion.current = {
        pose: samplePose(y, keys),
        page:
          current === "becoming"
            ? chapterPage(
                "becoming",
                heights.becoming * 0.08,
                heights.becoming * 0.72,
              )
            : current === "preface"
              ? chapterPage(
                  "preface",
                  heights.preface * 0.2,
                  heights.preface * 0.6,
                )
              : 0,
        chapter: current,
        scroll: y,
        copyTop: tops.copy,
        progress: Math.max(
          0,
          Math.min(1, (y - tops[current]) / heights[current]),
        ),
      };
      setChapter((old) => (old === current ? old : current));
      window.dispatchEvent(new Event("editorial-invalidate"));
    };
    const measure = () => {
      for (const id of chapterIds) {
        const section = document.getElementById(id);
        if (!section) continue;
        tops[id] = section.getBoundingClientRect().top + window.scrollY;
        heights[id] = section.offsetHeight;
      }
      keys = makeKeyframes(tops, heights, innerWidth < 700);
      update();
    };
    measure();
    ScrollTrigger.create({
      trigger: ".editorial-document",
      start: "top top",
      end: "bottom bottom",
      onUpdate: update,
      onRefresh: measure,
    });
    const lenis = new Lenis({
      smoothWheel: !reduced,
      syncTouch: false,
      lerp: reduced ? 1 : 0.08,
      wheelMultiplier: 1,
      touchMultiplier: 1,
    });
    const onLenisScroll = () => {
      update();
      window.dispatchEvent(new Event("editorial-invalidate"));
    };
    lenis.on("scroll", onLenisScroll);
    const ticker = (time: number) => {
      lenis.raf(time * 1000);
      ScrollTrigger.update();
    };
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(ticker);
    void document.fonts.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    window.addEventListener("resize", measure);
    return () => {
      active = false;
      gsap.ticker.remove(ticker);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      window.removeEventListener("resize", measure);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [reduced]);
  return { motion, chapter };
}
