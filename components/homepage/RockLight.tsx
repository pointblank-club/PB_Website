import Image, { type StaticImageData } from "next/image";
import styles from "./HeroSection.module.css";

export function RockLight({ glow, sizes }: { glow: StaticImageData; sizes: string }) {
  return (
    <>
      <Image src={glow} alt="" quality={85} sizes={sizes} loading="eager" fetchPriority="low" draggable={false} className={styles.crackGlow} />
      <Image src={glow} alt="" quality={85} sizes={sizes} loading="eager" fetchPriority="low" draggable={false} className={styles.crackPulse} />
    </>
  );
}
