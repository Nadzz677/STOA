import React from "react";
import { getPhilosopherPortrait } from "../lib/philosopherPortraits";
import { ClassicalBustAvatar } from "./ClassicalArtwork";

interface PhilosopherAvatarProps {
  slug?: string | null;
  name: string;
  className?: string;
}

export const PhilosopherAvatar: React.FC<PhilosopherAvatarProps> = ({
  slug,
  name,
  className = "h-12 w-12 rounded-xl border border-stone-border",
}) => {
  const portrait = getPhilosopherPortrait(slug);
  if (!portrait) {
    return <ClassicalBustAvatar className={className} />;
  }

  return (
    <img
      src={portrait}
      alt={name}
      loading="eager"
      decoding="async"
      className={`${className} bg-stone-recessed object-cover object-top`}
    />
  );
};
