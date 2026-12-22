import type { ReactNode } from "react";
import { PixelIcon } from "@/components/site/pixel-icon";
import type { Art } from "@/lib/art";

const apps: readonly { icon: Art; name: string; tile: string }[] = [
  { icon: "duck", name: "Ducks", tile: "#d7ecff" },
  { icon: "soup", name: "Soup", tile: "#fff1dc" },
  { icon: "moon", name: "Moon", tile: "#6a3df0" },
  { icon: "letter", name: "Pigeon", tile: "#e3ebff" },
  { icon: "cactus", name: "Cactus", tile: "#e2f4d9" },
  { icon: "ghost", name: "Ghosts", tile: "#6a3df0" },
  { icon: "key", name: "Keys", tile: "#1f6b5c" },
  { icon: "banana", name: "Bananas", tile: "#fff6c9" },
  { icon: "robot", name: "Barber", tile: "#27324a" },
  { icon: "cloud", name: "Clouds", tile: "#8cc8ff" },
  { icon: "fish", name: "Fish", tile: "#d5f1f4" },
];

export type Launcher = "ios" | "circle" | "squircle" | "rounded";

type Props = {
  /** The visitor's icon, 60 px wide. */
  icon: ReactNode;
  name: string;
  launcher: Launcher;
  /** Icons in the picture, the visitor's own included. */
  count?: number;
  label: string;
};

/** The top of a phone's home screen. */
export function Phone({ icon, name, launcher, count = 12, label }: Props) {
  const mine = 5;
  const tiles = apps.slice(0, count - 1).map((app) => (
    <span key={app.name} className="phone-app">
      <span className="phone-tile" style={{ background: app.tile }}>
        <PixelIcon name={app.icon} size={40} />
      </span>
      <span dir="auto">{app.name}</span>
    </span>
  ));
  tiles.splice(
    mine,
    0,
    <span key="mine" className="phone-app" data-mine="">
      <span className="phone-tile">{icon}</span>
      <span dir="auto">{name}</span>
    </span>,
  );
  return (
    <div className="phone" data-launcher={launcher} role="img" aria-label={label} data-user-content="">
      <div className="phone-screen">
        <div className="phone-status">
          <b>9:41</b>
          <i />
        </div>
        <div className="phone-apps">{tiles}</div>
      </div>
    </div>
  );
}
