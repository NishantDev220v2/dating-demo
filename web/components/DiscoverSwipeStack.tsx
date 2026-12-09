"use client";

import DiscoverProfileCard, {
  type DiscoverInterest,
  type DiscoverPhoto,
} from "@/components/DiscoverProfileCard";

export type { DiscoverInterest, DiscoverPhoto };
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { Heart, Star, X } from "lucide-react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

export type DiscoverProfile = {
  id: string;
  name: string;
  age: number;
  tag: string;
  location: string;
  matchPercent: number;
  photos: DiscoverPhoto[];
  interests: DiscoverInterest[];
  instanceId?: string;
};

export type SwipeDirection = "left" | "right" | "up";

export type DiscoverSwipeStackHandle = {
  swipe: (direction: SwipeDirection) => Promise<boolean>;
  /** Remove top card with animation without recording an interaction. */
  dismissTop: (direction?: SwipeDirection) => Promise<boolean>;
  getTopProfile: () => DiscoverProfile | null;
};

type DiscoverSwipeStackProps = {
  profiles: DiscoverProfile[];
  cardClassName?: string;
  onSwipe?: (
    direction: SwipeDirection,
    profile: DiscoverProfile,
  ) => Promise<boolean | void> | boolean | void;
  onDepleted?: () => void;
  loop?: boolean;
};

const MAX_ROTATION = 18;
const SWIPE_RATIO = 0.22;
const VELOCITY_COMMIT = 420;

const springSnap = { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.85 };
const springThrow = { type: "spring" as const, stiffness: 110, damping: 20, mass: 0.9 };

function exitDistance() {
  if (typeof window === "undefined") return 900;
  return Math.max(window.innerWidth, 480) * 1.35;
}

type SwipeStampProps = {
  variant: "like" | "nope" | "super";
  opacity: MotionValue<number>;
  scale: MotionValue<number>;
};

function SwipeStamp({ variant, opacity, scale }: SwipeStampProps) {
  const isLike = variant === "like";
  const isSuper = variant === "super";

  const positionClass = isSuper
    ? "left-1/2 bottom-44 -translate-x-1/2 sm:bottom-48"
    : isLike
      ? "left-4 sm:left-6 top-[14%] sm:top-[16%]"
      : "right-4 sm:right-6 top-[14%] sm:top-[16%]";

  return (
    <motion.div
      className={`pointer-events-none absolute z-40 ${positionClass}`}
      style={{
        opacity,
        scale,
        rotate: isSuper ? 0 : isLike ? -16 : 16,
      }}
      aria-hidden
    >
      <motion.div
        className={[
          "relative flex items-center gap-2 rounded-xl px-4 py-2.5 sm:px-5 sm:py-3",
          "border-[3px] backdrop-blur-md",
          isSuper
            ? "border-amber-400/95 bg-amber-500/25 shadow-[0_0_32px_rgba(251,191,36,0.45),0_8px_24px_rgba(0,0,0,0.2)]"
            : isLike
              ? "border-emerald-400/95 bg-emerald-500/20 shadow-[0_0_32px_rgba(52,211,153,0.45),0_8px_24px_rgba(0,0,0,0.2)]"
              : "border-primary-rose/95 bg-primary-rose/20 shadow-[0_0_32px_rgba(225,29,72,0.4),0_8px_24px_rgba(0,0,0,0.2)]",
        ].join(" ")}
      >
        <span
          className={`pointer-events-none absolute inset-1 rounded-lg border border-dashed opacity-40 ${
            isSuper
              ? "border-amber-300/60"
              : isLike
                ? "border-emerald-300/60"
                : "border-rose-300/60"
          }`}
        />

        {isSuper ? (
          <Star className="relative h-6 w-6 fill-amber-300 text-amber-300 drop-shadow-sm sm:h-7 sm:w-7" />
        ) : isLike ? (
          <Heart className="relative h-6 w-6 fill-emerald-400 text-emerald-400 drop-shadow-sm sm:h-7 sm:w-7" />
        ) : (
          <X className="relative h-6 w-6 stroke-3 text-primary-rose drop-shadow-sm sm:h-7 sm:w-7" />
        )}

        <span
          className={[
            "relative text-2xl font-black uppercase tracking-[0.18em] sm:text-[1.75rem]",
            isSuper ? "text-amber-200" : isLike ? "text-emerald-300" : "text-rose-200",
          ].join(" ")}
        >
          {isSuper ? "Favourite" : isLike ? "Like" : "Nope"}
        </span>
      </motion.div>
    </motion.div>
  );
}

type SwipeableCardProps = {
  profile: DiscoverProfile;
  onRemoved: (direction: SwipeDirection, options?: { silent?: boolean }) => void;
  flyOutRef: React.MutableRefObject<
    ((direction: SwipeDirection, silent?: boolean) => Promise<boolean>) | null
  >;
  dragX: ReturnType<typeof useMotionValue<number>>;
  onSwipe?: (
    direction: SwipeDirection,
    profile: DiscoverProfile,
  ) => Promise<boolean | void> | boolean | void;
};

function SwipeableCard({
  profile,
  onRemoved,
  flyOutRef,
  dragX,
  onSwipe,
}: SwipeableCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const [cardWidth, setCardWidth] = useState(320);
  const [cardHeight, setCardHeight] = useState(480);
  const [isProcessing, setIsProcessing] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const isExiting = useRef(false);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isExiting.current || isProcessing) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-photo-nav]")) return;
    dragControls.start(event);
  };

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const measure = () => {
      setCardWidth(el.offsetWidth || 320);
      setCardHeight(el.offsetHeight || 480);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const unsub = x.on("change", (latest) => dragX.set(latest));
    return unsub;
  }, [dragX, x]);

  const rotate = useTransform(x, [-cardWidth, 0, cardWidth], [-MAX_ROTATION, 0, MAX_ROTATION]);
  const scale = useTransform(
    [x, y],
    ([latestX, latestY]) => {
      const drag = Math.max(Math.abs(latestX as number), Math.abs(latestY as number));
      return 1 + Math.min(drag / (cardWidth * 2.5), 0.045);
    },
  );
  const likeOpacity = useTransform(x, [8, cardWidth * 0.28], [0, 1]);
  const nopeOpacity = useTransform(x, [-cardWidth * 0.28, -8], [1, 0]);
  const likeScale = useTransform(x, [0, cardWidth * 0.35], [0.55, 1.05]);
  const nopeScale = useTransform(x, [-cardWidth * 0.35, 0], [1.05, 0.55]);
  const superOpacity = useTransform(y, [-cardHeight * 0.28, -8], [1, 0]);
  const superScale = useTransform(y, [-cardHeight * 0.35, 0], [1.05, 0.55]);

  const flyOut = useCallback(
    async (direction: SwipeDirection, velocity = 0, silent = false): Promise<boolean> => {
      if (isExiting.current) return false;
      isExiting.current = true;
      setIsProcessing(true);

      // Validate interaction first (e.g. check 10 likes cap)
      if (!silent && onSwipe) {
        try {
          const res = await onSwipe(direction, profile);
          if (res === false) {
            isExiting.current = false;
            setIsProcessing(false);
            // Snap card back smoothly to center - DO NOT remove or change user
            await Promise.all([animate(x, 0, springSnap), animate(y, 0, springSnap)]);
            return false;
          }
        } catch {
          isExiting.current = false;
          setIsProcessing(false);
          await Promise.all([animate(x, 0, springSnap), animate(y, 0, springSnap)]);
          return false;
        }
      }

      if (direction === "up") {
        const throwVelocity = Math.min(velocity, -720);
        await Promise.all([
          animate(y, -exitDistance(), { ...springThrow, velocity: throwVelocity }),
          animate(x, x.get() * 0.4, springThrow),
        ]);
      } else {
        const exitX = direction === "right" ? exitDistance() : -exitDistance();
        const throwVelocity =
          direction === "right"
            ? Math.max(velocity, 720)
            : Math.min(velocity, -720);

        await Promise.all([
          animate(x, exitX, { ...springThrow, velocity: throwVelocity }),
          animate(y, y.get() + 28, { ...springThrow, velocity: 120 }),
        ]);
      }

      onRemoved(direction, { silent });
      return true;
    },
    [onRemoved, onSwipe, profile, x, y],
  );

  useEffect(() => {
    flyOutRef.current = (direction, silent = false) => {
      const v =
        direction === "up" ? -900 : direction === "right" ? 900 : -900;
      return flyOut(direction, v, silent);
    };
    return () => {
      flyOutRef.current = null;
    };
  }, [flyOut, flyOutRef]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (isExiting.current) return;

    const currentX = x.get();
    const currentY = y.get();
    const thresholdX = cardWidth * SWIPE_RATIO;
    const thresholdY = cardHeight * SWIPE_RATIO;

    const swipeUp =
      currentY < -thresholdY ||
      (info.velocity.y < -VELOCITY_COMMIT &&
        Math.abs(info.velocity.y) > Math.abs(info.velocity.x));

    if (swipeUp) {
      void flyOut("up", info.velocity.y);
      return;
    }

    if (currentX > thresholdX || info.velocity.x > VELOCITY_COMMIT) {
      void flyOut("right", info.velocity.x);
      return;
    }
    if (currentX < -thresholdX || info.velocity.x < -VELOCITY_COMMIT) {
      void flyOut("left", info.velocity.x);
      return;
    }

    void Promise.all([animate(x, 0, springSnap), animate(y, 0, springSnap)]);
  };

  return (
    <motion.div
      ref={cardRef}
      className={`absolute inset-0 z-50 select-none ${
        isProcessing ? "pointer-events-none" : "cursor-grab touch-none active:cursor-grabbing"
      }`}
      style={{
        x,
        y,
        rotate,
        scale,
        willChange: "transform",
      }}
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum
      dragElastic={0.14}
      dragConstraints={false}
      onDragEnd={onDragEnd}
      onPointerDown={startDrag}
      whileTap={{ scale: 1.01 }}
    >
      <DiscoverProfileCard
        name={profile.name}
        age={profile.age}
        tag={profile.tag}
        location={profile.location}
        matchPercent={profile.matchPercent}
        photos={profile.photos}
        interests={profile.interests}
        className="h-full w-full shadow-[0_24px_80px_rgba(0,0,0,0.18)]"
      />

      <SwipeStamp variant="like" opacity={likeOpacity} scale={likeScale} />
      <SwipeStamp variant="nope" opacity={nopeOpacity} scale={nopeScale} />
      <SwipeStamp variant="super" opacity={superOpacity} scale={superScale} />
    </motion.div>
  );
}

function BackCard({
  profile,
  dragX,
}: {
  profile: DiscoverProfile;
  dragX: ReturnType<typeof useMotionValue<number>>;
}) {
  const scale = useTransform(dragX, [-220, 0, 220], [0.97, 0.94, 0.97]);
  const y = useTransform(dragX, [-220, 0, 220], [4, 10, 4]);
  const opacity = useTransform(
    dragX,
    [-120, -24, 0, 24, 120],
    [1, 0.75, 0, 0.75, 1],
  );

  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-10 origin-center"
      style={{ scale, y, opacity, willChange: "transform" }}
    >
      <DiscoverProfileCard
        name={profile.name}
        age={profile.age}
        tag={profile.tag}
        location={profile.location}
        matchPercent={profile.matchPercent}
        photos={profile.photos}
        interests={profile.interests}
        className="h-full w-full"
      />
    </motion.div>
  );
}

export default forwardRef<DiscoverSwipeStackHandle, DiscoverSwipeStackProps>(
  function DiscoverSwipeStack(
    { profiles: initialProfiles, cardClassName = "", onSwipe, onDepleted, loop = false },
    ref,
  ) {
    const [profiles, setProfiles] = useState(initialProfiles);
    const flyOutRef = useRef<
      ((direction: SwipeDirection, silent?: boolean) => Promise<boolean>) | null
    >(null);
    const onDepletedRef = useRef(onDepleted);
    const sharedDragX = useMotionValue(0);

    useEffect(() => {
      onDepletedRef.current = onDepleted;
    }, [onDepleted]);

    useEffect(() => {
      setProfiles(initialProfiles);
    }, [initialProfiles]);

    const topProfile = profiles[0];
    const nextProfile = profiles[1];

    useImperativeHandle(
      ref,
      () => ({
        swipe: (direction) =>
          flyOutRef.current ? flyOutRef.current(direction, false) : Promise.resolve(false),
        dismissTop: (direction = "up") =>
          flyOutRef.current ? flyOutRef.current(direction, true) : Promise.resolve(false),
        getTopProfile: () => topProfile ?? null,
      }),
      [topProfile],
    );

    const handleRemoved = useCallback(
      (direction: SwipeDirection, options?: { silent?: boolean }) => {
        if (!topProfile) return;
        sharedDragX.set(0);

        if (loop && profiles.length > 0) {
          setProfiles((prev) => {
            if (prev.length === 0) return prev;
            const current = prev[0];
            const nextInstance = {
              ...current,
              instanceId: `${current.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            };
            if (prev.length === 1) {
              return [
                { ...current, instanceId: `${current.id}-${Date.now()}-1` },
                { ...current, instanceId: `${current.id}-${Date.now()}-2` },
              ];
            }
            return [...prev.slice(1), nextInstance];
          });
        } else {
          const willDeplete = profiles.length <= 1;
          setProfiles((prev) => prev.slice(1));
          if (willDeplete) {
            queueMicrotask(() => onDepletedRef.current?.());
          }
        }
      },
      [sharedDragX, topProfile, profiles.length, loop],
    );

    if (profiles.length === 0) {
      return (
        <div
          className={`flex items-center justify-center overflow-visible rounded-[20px] border border-dashed border-border bg-surface/60 text-center md:rounded-[24px] ${cardClassName}`}
        >
          <p className="px-6 text-sm font-medium text-text-muted">
            No more profiles nearby. Check back soon!
          </p>
        </div>
      );
    }

    return (
      <div
        className={`relative isolate overflow-visible ${cardClassName}`}
        style={{ perspective: 1200 }}
      >
        {nextProfile && (
          <BackCard
            key={nextProfile.instanceId ?? nextProfile.id}
            profile={nextProfile}
            dragX={sharedDragX}
          />
        )}

        {topProfile && (
          <SwipeableCard
            key={topProfile.instanceId ?? topProfile.id}
            profile={topProfile}
            onRemoved={handleRemoved}
            flyOutRef={flyOutRef}
            dragX={sharedDragX}
            onSwipe={onSwipe}
          />
        )}
      </div>
    );
  },
);
