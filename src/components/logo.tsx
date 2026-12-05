import { APP_NAME } from "@/lib/brand";

/**
 * Plain text placeholder. The header reads APP_NAME; the last word is the accent.
 * Do not add an icon or an animated mark here.
 */
export function Logo({ className = "" }: { className?: string }) {
  const words = APP_NAME.trim().split(/\s+/);
  const last = words.pop() ?? "";
  const rest = words.join(" ");

  return (
    <span className={`brand ${className}`}>
      {rest} <b>{last}</b>
    </span>
  );
}
