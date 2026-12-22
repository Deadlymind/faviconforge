import { type Art, pathsOf } from "@/lib/art";

/** A picture of 8 × 8 pixels. Its sizes are multiples of eight, so that every pixel is a square. */
export function PixelIcon({ name, size = 16, className }: { name: Art; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      {pathsOf(name).map(({ fill, d }) => (
        <path key={fill} fill={fill} d={d} />
      ))}
    </svg>
  );
}
