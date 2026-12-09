import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CircleHelp,
  CircleSlash,
  Cross,
  Flame,
  Flower2,
  Layers,
  Leaf,
  MoonStar,
  Shield,
  Sparkles,
  Star,
  Sun,
} from "lucide-react";

export type ReligionDisplayMeta = {
  desc: string;
  Icon: LucideIcon;
};

const RELIGION_META: Record<string, ReligionDisplayMeta> = {
  hinduism: {
    desc: "Ancient traditions.",
    Icon: Sun,
  },
  spiritualism: {
    desc: "Beyond organized faith.",
    Icon: Sparkles,
  },
  islam: {
    desc: "Faith and community.",
    Icon: MoonStar,
  },
  christianity: {
    desc: "Christ-centered belief.",
    Icon: Cross,
  },
  atheism: {
    desc: "Secular worldview.",
    Icon: CircleSlash,
  },
  agnosticism: {
    desc: "Open to possibility.",
    Icon: CircleHelp,
  },
  buddhism: {
    desc: "Path of awakening.",
    Icon: Flower2,
  },
  judaism: {
    desc: "Jewish heritage.",
    Icon: Star,
  },
  zoroastrianism: {
    desc: "Light and truth.",
    Icon: Flame,
  },
  sikhism: {
    desc: "Equality and service.",
    Icon: Shield,
  },
  jainism: {
    desc: "Non-violence and peace.",
    Icon: Leaf,
  },
  other: {
    desc: "Something else.",
    Icon: Layers,
  },
};

const DEFAULT_META: ReligionDisplayMeta = {
  desc: "Your belief system.",
  Icon: BookOpen,
};

export function getReligionDisplayMeta(name: string): ReligionDisplayMeta {
  const key = name.trim().toLowerCase();
  return RELIGION_META[key] ?? DEFAULT_META;
}
