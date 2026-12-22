"use client";
import { useState } from "react";
import { FirstIcon } from "@/components/home/first";
import { Drawn } from "@/components/places/drawn";
import { type Launcher, Phone } from "@/components/places/phone";
import { useSay } from "@/lib/hooks";
import { siteName } from "@/lib/icon/snippets";
import { useDesk } from "./desk-context";
import { Choices, Toggle } from "./fields";

const masks: readonly { value: Exclude<Launcher, "ios">; label: string }[] = [
  { value: "circle", label: "Circle" },
  { value: "squircle", label: "Squircle" },
  { value: "rounded", label: "Rounded" },
];

/** The home screens of both kinds of phones, and the maskable icon that Android cuts into shape. */
export function Phones() {
  const { work, drawing } = useDesk();
  const say = useSay();
  const [mask, setMask] = useState<(typeof masks)[number]["value"]>("circle");
  const [zone, setZone] = useState(true);
  const name = work.app.shortName.trim() || siteName(work.app);
  const sheet = drawing?.sheet;
  const whole = sheet ? <Drawn sheet={sheet} purpose="maskable" size={512} shown={192} /> : <FirstIcon size={192} tile />;
  return (
    <div className="phones">
      <figure>
        <Phone launcher="ios" name={name} icon={sheet ? <Drawn sheet={sheet} purpose="apple" size={180} shown={60} /> : <FirstIcon size={60} tile />} label={say("Your icon on an iPhone")} />
        <figcaption>iPhone and iPad</figcaption>
      </figure>
      <figure>
        <Phone launcher={mask} name={name} icon={sheet ? <Drawn sheet={sheet} purpose="maskable" size={192} shown={60} /> : <FirstIcon size={60} tile />} label={say("Your icon on an Android phone")} />
        <figcaption>Android</figcaption>
      </figure>
      <div className="phones-mask">
        <div className="mask" data-launcher={mask} role="img" aria-label={say("The full maskable image with its safe zone")}>
          {whole}
          <span>{whole}</span>
          {zone ? <i /> : null}
        </div>
        <Choices label="Launcher mask shape" value={mask} options={masks} onChange={setMask} />
        <Toggle label="Show safe zone" checked={zone} onChange={setZone} hint="Launchers cut away everything outside their shape. Inside the circle nothing is lost." />
      </div>
    </div>
  );
}
