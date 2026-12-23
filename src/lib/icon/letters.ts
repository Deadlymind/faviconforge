// Letters as people see them: "👩‍🚀" is one, although it is made of five parts.

let cutter: Intl.Segmenter | null | undefined;

export function graphemes(value: string): string[] {
  if (cutter === undefined) cutter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  return cutter ? Array.from(cutter.segment(value), (part) => part.segment) : Array.from(value);
}

export const firstGrapheme = (value: string): string => graphemes(value.trim())[0] ?? "";

export const countGraphemes = (value: string): number => graphemes(value).filter((letter) => letter.trim()).length;

/** Whether this letter is a small picture. Signs such as © and ★ are drawn like letters, in the letter colour. */
export function isEmoji(letter: string): boolean {
  if (/\p{Emoji_Presentation}|\p{Regional_Indicator}|\u20E3|\uFE0F/u.test(letter)) return true;
  return /\p{Emoji}/u.test(letter) && (letter.codePointAt(0) ?? 0) >= 0x2600;
}

/**
 * The direction a name is read in, by its first letter. `dir="auto"` finds the same, but no style can ask for the
 * result: the build turns `:dir(rtl)` into a question about the language of the page.
 */
export const directionOf = (text: string): "ltr" | "rtl" => (/^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(text) ? "rtl" : "ltr");

/** What somebody typed into the one field on the home page: the newest emoji, or up to three letters. `cut` says that there were more. */
export function readTyped(value: string): { typed: { emoji: string } | { text: string }; cut: boolean } {
  const letters = graphemes(value);
  const emoji = letters.findLast(isEmoji);
  return emoji ? { typed: { emoji }, cut: false } : { typed: { text: letters.slice(0, 3).join("") }, cut: letters.length > 3 };
}
