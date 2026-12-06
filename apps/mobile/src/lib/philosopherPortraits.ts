import antipaterOfTarsus from "../assets/philosophers/antipater-of-tarsus.jpg";
import aristoOfChios from "../assets/philosophers/aristo-of-chios.jpg";
import catoTheYounger from "../assets/philosophers/cato-the-younger.jpg";
import chrysippus from "../assets/philosophers/chrysippus.jpg";
import cicero from "../assets/philosophers/cicero.jpg";
import cleanthes from "../assets/philosophers/cleanthes.jpg";
import cornutus from "../assets/philosophers/cornutus.jpg";
import diogenesOfBabylon from "../assets/philosophers/diogenes-of-babylon.jpg";
import epictetus from "../assets/philosophers/epictetus.jpg";
import hecatoOfRhodes from "../assets/philosophers/hecato-of-rhodes.jpg";
import hierocles from "../assets/philosophers/hierocles.jpg";
import marcusAurelius from "../assets/philosophers/marcus-aurelius.jpg";
import musoniusRufus from "../assets/philosophers/musonius-rufus.jpg";
import panaetius from "../assets/philosophers/panaetius.jpg";
import persius from "../assets/philosophers/persius.jpg";
import posidonius from "../assets/philosophers/posidonius.jpg";
import seneca from "../assets/philosophers/seneca.jpg";
import zenoOfCitium from "../assets/philosophers/zeno-of-citium.jpg";

export const PHILOSOPHER_PORTRAITS: Record<string, string> = {
  "antipater-of-tarsus": antipaterOfTarsus,
  "aristo-of-chios": aristoOfChios,
  "cato-the-younger": catoTheYounger,
  chrysippus,
  cicero,
  cleanthes,
  cornutus,
  "diogenes-of-babylon": diogenesOfBabylon,
  epictetus,
  "hecato-of-rhodes": hecatoOfRhodes,
  hierocles,
  "marcus-aurelius": marcusAurelius,
  "musonius-rufus": musoniusRufus,
  panaetius,
  persius,
  posidonius,
  seneca,
  "zeno-of-citium": zenoOfCitium,
};

export function getPhilosopherPortrait(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return PHILOSOPHER_PORTRAITS[slug.trim().toLowerCase()] ?? null;
}
