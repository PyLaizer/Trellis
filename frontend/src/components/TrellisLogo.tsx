import type { SVGProps } from "react";

interface TrellisLogoProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Trellis Brand Mark — Concept 2: Woven Trellis Lattice.
 * Four chamfered diagonal struts (3 Burnished Copper #EA7A3D, 1 Ice Blue #38BDF8)
 * with 4-fold over-under rotational weave symmetry and crisp negative-space gaps.
 */
export function TrellisLogo({ size = 32, className, ...props }: TrellisLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <g transform="rotate(45 18 18)">
        {/* Strut 1 (0° — Burnished Copper) */}
        <g fill="#EA7A3D">
          <rect x="4.5" y="11.4" width="13.6" height="4.6" rx="1.15" />
          <rect x="26.4" y="11.4" width="5.1" height="4.6" rx="1.15" />
        </g>

        {/* Strut 2 (90° — Ice Blue accent strut) */}
        <g transform="rotate(90 18 18)" fill="#38BDF8">
          <rect x="4.5" y="11.4" width="13.6" height="4.6" rx="1.15" />
          <rect x="26.4" y="11.4" width="5.1" height="4.6" rx="1.15" />
        </g>

        {/* Strut 3 (180° — Burnished Copper) */}
        <g transform="rotate(180 18 18)" fill="#EA7A3D">
          <rect x="4.5" y="11.4" width="13.6" height="4.6" rx="1.15" />
          <rect x="26.4" y="11.4" width="5.1" height="4.6" rx="1.15" />
        </g>

        {/* Strut 4 (270° — Burnished Copper) */}
        <g transform="rotate(270 18 18)" fill="#EA7A3D">
          <rect x="4.5" y="11.4" width="13.6" height="4.6" rx="1.15" />
          <rect x="26.4" y="11.4" width="5.1" height="4.6" rx="1.15" />
        </g>
      </g>
    </svg>
  );
}
