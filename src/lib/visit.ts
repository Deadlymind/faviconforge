// The icon of the home page. It stays as long as the visit lasts, whatever other page is looked at meanwhile.
import type { Work } from "./icon/types";
import { emptyWork } from "./icon/work";

let icon: Work = emptyWork;
let held: Work | null = null;

export const iconOfVisit = (): Work => icon;
export const rememberIcon = (work: Work): void => {
  icon = work;
};
/** This one stays behind when the home page is left: it is from an earlier visit, or something else goes along. */
export const holdIcon = (work: Work): void => {
  held = work;
};
/** What goes along to the generator, whichever way somebody takes there. */
export const iconToTake = (): Work | null => (icon === emptyWork || icon === held ? null : icon);
