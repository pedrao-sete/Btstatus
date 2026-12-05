import { APP_NAME } from "@/lib/brand";

/**
 * Plain text placeholder. Screens should use this component instead of
 * drawing the name themselves. A later design can replace the whole
 * component; do not add an animated mark here.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline text-[22px] leading-none font-bold tracking-tight text-tinta-900 ${className}`}>
      {APP_NAME}
      <span data-logo-slot="question" aria-hidden="true" className="text-mar-700">
        ?
      </span>
    </span>
  );
}
