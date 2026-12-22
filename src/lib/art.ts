// Small pictures made of 8 × 8 pixels: the icons of the pages, and of websites that do not exist.
const colours: Record<string, string> = {
  k: "currentColor",
  i: "#1a2130",
  w: "#ffffff",
  e: "#e8481c",
  o: "#ff9a3d",
  y: "#ffc21f",
  g: "#1f9d55",
  b: "#2f6bff",
  s: "#8cc8ff",
  p: "#ff7bac",
  v: "#6a3df0",
  r: "#d92d20",
  n: "#8a5a2b",
  c: "#8f9db0",
};

export const art = {
  anvil: ["........", "kkkkkkkk", ".kkkkkk.", "..kkkk..", "...kk...", "...kk...", "..kkkk..", ".kkkkkk."],
  lens: [".kkkk...", "k....k..", "k....k..", "k....k..", ".kkkkk..", ".....kk.", "......kk", ".......k"],
  question: ["..kkkk..", ".kk..kk.", ".....kk.", "....kk..", "...kk...", "........", "...kk...", "...kk..."],
  lock: ["..kkkk..", "..k..k..", "..k..k..", ".kkkkkk.", ".kkeekk.", ".kkeekk.", ".kkkkkk.", "........"],
  pencil: ["......ee", ".....kee", "....kkk.", "...kkk..", "..kkk...", ".kkk....", ".kk.....", "k......."],
  eraser: ["........", "....kkk.", "...keeek", "..keeekk", ".kwkekk.", ".kwwkk..", "..kkk...", "kkkkkkkk"],
  bucket: ["...k....", "..k.k...", ".k...k..", "keeeeek.", ".keeek.e", "..kek..e", "...k...e", "........"],
  dropper: [".....kk.", "....kkkk", ".....kkk", "....k.k.", "...k.k..", "..k.k...", ".e.k....", "ee......"],
  restore: ["..k.....", ".kk.....", "kkkkkk..", ".kk...k.", "..k...k.", "......k.", "..kkkk..", "........"],
  mirrorX: ["k..kk..e", "kk.kk.ee", "kkk..eee", "kkkkkeee", "kkk..eee", "kk.kk.ee", "k..kk..e", "........"],
  mirrorY: ["kkkkkkk.", ".kkkkk..", "..kkk...", "k..k..k.", "k..e..k.", "..eee...", ".eeeee..", "eeeeeee."],
  grid: ["kk.kk.ee", "kk.kk.ee", "........", "kk.ee.kk", "kk.ee.kk", "........", "ee.kk.kk", "ee.kk.kk"],
  box: ["..kkkk..", ".k.kk.k.", "kkkeekkk", "k..ee..k", "k......k", "k......k", "k......k", "kkkkkkkk"],
  duck: ["...yy...", "..yiyy..", ".eeyyy..", "...yy...", "y..yyyy.", "yyyyyyyy", ".yyyyyy.", "..yyyy.."],
  soup: ["..c..c..", "...c..c.", "..c..c..", "rrrrrrrr", "rooooror", ".rrrrrr.", ".rrrrrr.", "..rrrr.."],
  moon: ["vvvvvvvv", "vvvyyvvv", "vvyyvvvv", "vvyyvvvv", "vvyyvvvv", "vvyyyvyv", "vvvyyyvv", "vvvvvvvv"],
  sock: ["..gggg..", "..wwww..", "..gggg..", "..wwww..", "..gggg..", ".gggggg.", "oogggggg", "oogggg.."],
  ladder: [".n....n.", ".nnnnnn.", ".n....n.", ".nnnnnn.", ".n....n.", ".nnnnnn.", ".n....n.", ".n....n."],
  cactus: ["...gg...", ".g.gg...", ".g.gg.g.", ".gggg.g.", "...gggg.", "...gg...", ".eeeeee.", "..eeee.."],
  cloud: ["ssssssss", "ssswwsss", "sswwwwss", "swwwwwws", "wwwwwwww", "wwwwwwww", "ssssssss", "ssssssss"],
  letter: ["........", "bbbbbbbb", "bwbbbbwb", "bbwbbwbb", "bbbwwbbb", "bbbbbbbb", "bbbbbbbb", "........"],
  fish: ["........", "..oooo.e", ".oooooee", "oioooooe", "oooooooe", ".oooooee", "..oooo.e", "........"],
  radio: ["......p.", ".....p..", "pppppppp", "pwwppyyp", "pwwppppp", "pppppwwp", "pppppppp", ".p....p."],
  key: ["........", ".yyy....", "yy.yy...", "y...yyyy", "yy.yy.yy", ".yyy..y.", "........", "........"],
  snail: ["..nnnn..", ".nnoonn.", ".nonnon.", ".noonnn.", "pnnnnnn.", "pppppppp", ".pppppp.", "........"],
  toast: [".nnnnnn.", "nyyyyyyn", "nyyyyyyn", ".nyyyyn.", ".nyyyyn.", ".nyyyyn.", ".nyyyyn.", ".nnnnnn."],
  lighthouse: ["...yy...", "...rr...", "..cccc..", "..rrrr..", "..cccc..", ".rrrrrr.", ".cccccc.", "bbbbbbbb"],
  umbrella: ["...r....", "..rrrr..", ".rrrrrr.", "rrrrrrrr", "...n....", "...n....", ".n.n....", ".nnn...."],
  robot: ["...c....", ".cccccc.", ".cbccbc.", ".cccccc.", ".crrrrc.", ".cccccc.", "...cc...", ".cccccc."],
  banana: ["......n.", ".....yy.", ".....yy.", "....yyy.", "...yyy..", "yyyyyy..", ".yyyy...", "........"],
  ghost: ["vvwwwwvv", "vwwwwwwv", "vwiwwiwv", "vwiwwiwv", "vwwwwwwv", "vwwwwwwv", "vwwwwwwv", "vwvwwvwv"],
  checkers: ["rrwwrrww", "rrwwrrww", "wwrrwwrr", "wwrrwwrr", "rrwwrrww", "rrwwrrww", "wwrrwwrr", "wwrrwwrr"],
  potato: ["........", "..nnnn..", ".nnnnnn.", "nninnnnn", "nnnnninn", "nnnnnnnn", ".nninnn.", "..nnnn.."],
} as const satisfies Record<string, readonly string[]>;

export type Art = keyof typeof art;

/** One path per colour, in units of one pixel. */
export function pathsOf(name: Art): { fill: string; d: string }[] {
  const paths = new Map<string, string>();
  art[name].forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      let end = x + 1;
      while (row[end] === row[x]) end++;
      if (row[x] !== ".") paths.set(row[x], `${paths.get(row[x]) ?? ""}M${x} ${y}h${end - x}v1H${x}z`);
      x = end;
    }
  });
  return [...paths].map(([sign, d]) => ({ fill: colours[sign], d }));
}
