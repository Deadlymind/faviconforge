/** The zeros of Arabic, Persian and Urdu, Hindi, Bengali and full-width digits. The other nine follow each of them. */
const zeros = [0x660, 0x6f0, 0x966, 0x9e6, 0xff10];

/** A number as people type it: with a comma or a point, with any minus sign and in the digits of their keyboard. Null when it is none. */
export function readNumber(text: string): number | null {
  const plain = text
    .trim()
    .replace(/\p{Nd}/gu, (digit) => {
      const code = digit.codePointAt(0) ?? 0;
      const zero = zeros.find((first) => code >= first && code < first + 10);
      return zero === undefined ? digit : String(code - zero);
    })
    .replace(/[,٫．]/, ".")
    .replace(/^[\u2212\u2013\uff0d]/, "-");
  const value = Number(plain);
  return plain !== "" && Number.isFinite(value) ? value : null;
}
