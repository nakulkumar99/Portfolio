"use client";

import { HeroScrub } from "./hero-scrub";
import { HeroInfoBar } from "./HeroInfoBar";

/**
 * Leave this null to show the built-in PLACEHOLDER PC.
 * Drop the real model at public/models/pc.glb and set this to "/models/pc.glb".
 */
const MODEL_URL: string | null = null;
const FALLBACK_IMAGE = "/hero-frames/frame-001.webp";

const Hero = () => {
  return (
    <HeroScrub
      id="home"
      modelUrl={MODEL_URL}
      titleTop="NAKUL"
      titleBottom="KUMAR"
      accentHex="#5b21b6"
      fallbackImage={FALLBACK_IMAGE}
    >
      <HeroInfoBar />
    </HeroScrub>
  );
};

export default Hero;
