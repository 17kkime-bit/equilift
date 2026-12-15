/**
 * Equilift's mark: a balance triangle. Its three sides stand for lifting, nutrition,
 * and mindfulness; the bar and dot are a lifter's barbell and head at the center.
 * Uses currentColor, so it matches whatever text color it sits next to.
 */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={Math.round((size * 30) / 22)}
      height={size}
      viewBox="0 0 30 22"
      aria-hidden="true"
      style={{ display: "inline-block", verticalAlign: "-0.15em", flexShrink: 0 }}
    >
      <polygon points="15,2 27,20 3,20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="15" cy="13" r="3.2" fill="currentColor" />
      <rect x="7" y="7.8" width="16" height="2" rx="1" fill="currentColor" />
    </svg>
  );
}
