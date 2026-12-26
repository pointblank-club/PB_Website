"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import WocCallout from "@/components/homepage/WocCallout";
import PbctfBanner from "@/components/ui/PbctfBanner";
import {
  ridgeFar,
  trophy,
  columnsFar,
  cliffFront,
  ridgeGlow,
  columnsGlow,
  cliffGlow,
} from "./images";
import { RockLight } from "@/components/homepage/RockLight";
import styles from "./HeroSection.module.css";

// Exact rendered widths derived from HeroSection.module.css:
// <=480px: 510px-tall scene (906px frame), 481-900px: 600px-tall scene (1066px frame), >900px: viewport-scaled frame.
const RIDGE_SIZES = "(max-width: 480px) 826px, (max-width: 900px) 972px, 104vw";
const COLUMNS_SIZES = "(max-width: 480px) 522px, (max-width: 900px) 614px, 66vw";
const TROPHY_SIZES = "(max-width: 480px) 171px, (max-width: 900px) 201px, 26vw";
const CLIFF_SIZES = "(max-width: 480px) 1026px, (max-width: 900px) 1208px, 129vw";

function drift(section: HTMLElement, nx: number, ny: number) {
  for (const el of section.querySelectorAll<HTMLElement>("[data-drift]")) {
    const depth = Number(el.dataset.drift);
    el.style.transform = `translate3d(${(nx * -depth).toFixed(1)}px, ${(ny * -depth * 0.5).toFixed(1)}px, 0)`;
  }
}

type Fx = "lite" | "full";

// `?hero=full` or `?hero=lite` forces a tier.
function useHeroEffects(): Fx {
  const [fx, setFx] = useState<Fx>("lite");

  useEffect(() => {
    const forced = new URLSearchParams(location.search).get("hero");
    if (forced === "lite") return;

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const capable =
      forced === "full" ||
      (!matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !nav.connection?.saveData &&
        !/2g$/.test(nav.connection?.effectiveType ?? "") &&
        (nav.hardwareConcurrency ?? 4) >= 4 &&
        (nav.deviceMemory ?? 8) >= 4 &&
        sessionStorage.getItem("pb-hero") !== "lite");
    if (!capable) return;

    let cancelled = false;
    let frame = 0;
    const timers: number[] = [];

    function watch() {
      const times: number[] = [];
      const tick = (now: number) => {
        if (cancelled) return;
        times.push(now);
        if (now - times[0] < 2000) {
          frame = requestAnimationFrame(tick);
          return;
        }
        const fps = ((times.length - 1) * 1000) / (now - times[0]);
        if (fps < 45) {
          sessionStorage.setItem("pb-hero", "lite");
          setFx("lite");
        }
      };
      frame = requestAnimationFrame(tick);
    }

    function enable() {
      if (cancelled) return;
      setFx("full");
      // Let the glow images decode before judging the frame rate.
      if (forced !== "full") timers.push(window.setTimeout(watch, 1500));
    }

    // Safari has no requestIdleCallback.
    const afterIdle = () =>
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(enable, { timeout: 2000 })
        : timers.push(window.setTimeout(enable, 200));
    if (document.readyState === "complete") afterIdle();
    else window.addEventListener("load", afterIdle, { once: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      window.removeEventListener("load", afterIdle);
    };
  }, []);

  return fx;
}

export default function HeroSection({
  pbctfOpen = false,
  pbwocOpen = false,
}: {
  pbctfOpen?: boolean;
  pbwocOpen?: boolean;
}) {
  // The glass mask reuses the trophy file the <img> picked from its srcset; pointing it at trophy.src would download the original as well.
  // Masks are fetched in CORS mode, so the <img> loads with crossOrigin too, or the browser fetches the same file again.
  const [trophyMask, setTrophyMask] = useState("");
  const fx = useHeroEffects();
  const full = fx === "full";
  const sectionRef = useRef<HTMLElement>(null);
  const trophyImgRef = useRef<HTMLImageElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const pending = useRef(0);

  // Sync mask if the trophy finished loading before React attached onLoad.
  useEffect(() => {
    const img = trophyImgRef.current;
    if (img?.complete && img.currentSrc) {
      setTrophyMask(`url("${img.currentSrc}")`);
    }
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => section.toggleAttribute("data-offscreen", !entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(pending.current), []);

  function applyPointer() {
    pending.current = 0;
    const section = sectionRef.current;
    const at = pointer.current;
    if (!section || !at) return;
    const bounds = section.getBoundingClientRect();
    const nx = (at.x - bounds.left) / bounds.width * 2 - 1, ny = (at.y - bounds.top) / bounds.height * 2 - 1;
    if (full) {
      const lit = [...section.querySelectorAll<HTMLElement>("[data-rock-light]")];
      const litBoxes = lit.map((el) => el.getBoundingClientRect());
      lit.forEach((el, i) => {
        el.style.setProperty("--lx", `${(at.x - litBoxes[i].left).toFixed(0)}px`);
        el.style.setProperty("--ly", `${(at.y - litBoxes[i].top).toFixed(0)}px`);
      });
      section.style.setProperty("--lp", "1");
    }
    drift(section, nx, ny);
  }

  function movePointer(event: PointerEvent<HTMLElement>) {
    pointer.current = { x: event.clientX, y: event.clientY };
    if (!pending.current) pending.current = requestAnimationFrame(applyPointer);
  }

  function leavePointer(event: PointerEvent<HTMLElement>) {
    pointer.current = null;
    cancelAnimationFrame(pending.current);
    pending.current = 0;
    drift(event.currentTarget, 0, 0);
    event.currentTarget.style.setProperty("--lp", "0");
  }

  return (
    <section ref={sectionRef} id="home" aria-labelledby="hero-heading" className={styles.hero} data-fx={fx}
      onPointerDown={movePointer} onPointerMove={movePointer} onPointerLeave={leavePointer}>
      <div className={styles.scene}>
        <div className={styles.frame}>
          <div aria-hidden="true" data-rock-light data-parallax data-drift="6" className={`${styles.layer} ${styles.ridge}`}>
            <Image src={ridgeFar} alt="" preload fetchPriority="high" decoding="sync" sizes={RIDGE_SIZES} draggable={false} />
            {full && <RockLight glow={ridgeGlow} sizes={RIDGE_SIZES} />}
          </div>
          <div aria-hidden="true" data-rock-light data-parallax data-drift="10" className={`${styles.layer} ${styles.columns}`}>
            <Image src={columnsFar} alt="" loading="eager" fetchPriority="auto" sizes={COLUMNS_SIZES} draggable={false} />
            {full && <RockLight glow={columnsGlow} sizes={COLUMNS_SIZES} />}
          </div>
          <div data-layer="trophy" data-parallax data-drift="18" className={`${styles.layer} ${styles.trophy}`}>
            <Image ref={trophyImgRef} src={trophy}
              alt="Point Blank's crystal trophy for the FOSS Awards 2026 Student Community of the Year"
              loading="eager" fetchPriority="auto" sizes={TROPHY_SIZES} draggable={false} crossOrigin="anonymous"
              onLoad={(event) => setTrophyMask(`url("${event.currentTarget.currentSrc}")`)} />
            {full && <span aria-hidden="true" className={styles.charge} />}
            {full && trophyMask && <span aria-hidden="true" className={styles.glass}
              style={{ maskImage: trophyMask, WebkitMaskImage: trophyMask }} />}
          </div>
          <div aria-hidden="true" data-rock-light data-parallax data-drift="22" className={`${styles.layer} ${styles.cliff}`}>
            <Image src={cliffFront} alt="" loading="eager" fetchPriority="auto" sizes={CLIFF_SIZES} draggable={false} />
            {full && <RockLight glow={cliffGlow} sizes={CLIFF_SIZES} />}
          </div>
          <div aria-hidden="true" data-parallax data-drift="9" className={styles.fogBack} />
          <div aria-hidden="true" data-parallax data-drift="24" className={styles.fogFront} />
        </div>
      </div>
      <div aria-hidden="true" className={styles.scrim} />

      <div className={styles.inner}>
        <div data-parallax className={styles.copy}>
          <h1 id="hero-heading" className={styles.heading}>
            <span className={styles.headingLine}>
              <span className={styles.silver}>We Are</span>{" "}<span className={styles.brackets} aria-hidden="true">&lt;. &gt;</span>
            </span>
            <span className={styles.headingLine}>
              <span className={styles.green}>Point</span>{" "}<span className={styles.silver}>Blank</span>
            </span>
          </h1>
          <p className={styles.tagline}>Student run Open Source Community from India</p>
          {(pbctfOpen || pbwocOpen) && (
            <div className={`${styles.award}${pbctfOpen ? ` ${styles.awardWide}` : ""}`}>
              {pbctfOpen ? <PbctfBanner /> : <WocCallout />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
