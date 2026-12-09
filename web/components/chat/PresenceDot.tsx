type PresenceDotProps = {
  online: boolean;
  size?: "sm" | "md";
  className?: string;
};

const sizeClass = {
  sm: "h-2.5 w-2.5 border",
  md: "h-4 w-4 border-[3px]",
} as const;

export default function PresenceDot({
  online,
  size = "md",
  className = "",
}: PresenceDotProps) {
  return (
    <span
      role="status"
      aria-label={online ? "Online" : "Offline"}
      className={`absolute bottom-0 right-0 rounded-full border-surface shadow-sm transition-colors duration-300 ${sizeClass[size]} ${
        online ? "bg-[#2D7A4F] dark:bg-[#52B788]" : "bg-text-muted/45"
      } ${className}`}
    />
  );
}
