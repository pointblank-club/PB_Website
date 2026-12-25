"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { mark } from "./images";
import styles from "./WocCallout.module.css";

// Where each flake starts, how big it is, how long it takes to fall and when it sets off.
// Written out rather than randomised, so the server and the browser draw the same snow.
const FLAKES = [
  [3, 3, 9, 0], [8, 2, 13, -6], [13, 4, 8, -3], [18, 2, 11, -9], [23, 3, 14, -1], [28, 2, 9, -5],
  [33, 3, 12, -11], [38, 4, 10, -2], [43, 2, 13, -7], [48, 3, 8, -4], [53, 2, 12, -10],
  [58, 4, 10, -1], [63, 3, 14, -8], [68, 2, 9, -5], [73, 3, 11, -2], [78, 2, 13, -12],
  [83, 4, 9, -6], [88, 3, 12, -3], [93, 2, 10, -9], [97, 3, 14, -4],
].map(([x, size, seconds, delay], i) => ({
  "--x": `${x}%`,
  "--s": `${size}px`,
  "--t": `${seconds}s`,
  "--d": `${delay}s`,
  "--o": size / 6,
  "--drift": `${i % 2 ? 14 : -10}px`,
  "--rest": `${(i * 37) % 90}%`,
})) as CSSProperties[];

/**
 * Point Blank Winter of Code, announced in the hero while maintainer registration is open.
 * PBWoC is a separate app served under /woc, so these are plain links: a client-side
 * navigation would look for the page in this app.
 */
export default function WocCallout() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={styles.card}
    >
      <div className={styles.panel}>
        <div aria-hidden className={styles.snow}>
          {FLAKES.map((flake, i) => (
            <span key={i} className={styles.flake} style={flake} />
          ))}
        </div>

        <a href="/woc" className={styles.head}>
          <Image src={mark} unoptimized loading="eager" alt="" className={styles.mark} />
          <span>
            <span className={styles.label}>Now open to contributors</span>
            <span className={styles.title}>Point Blank Winter of Code</span>
            <span className={styles.note}>Coding Period Runs from 14-31 December.</span>
          </span>
        </a>

        <div className={styles.actions}>
          <a href="/woc/register" className="btn btn-green">
            Start Contributing
          </a>
          <a href="/woc" className={styles.more}>
            What is PBWoC?
          </a>
        </div>
      </div>
    </motion.div>
  );
}
