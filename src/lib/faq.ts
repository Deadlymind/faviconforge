export interface Answer {
  q: string;
  a: string;
}

/** The question most people have once they hold the files. Other pages lead to its answer. */
export const howToAdd = "How do I add the icons to my site?";
/** The place of an answer on its page. It is made of the English question, whatever language is on the screen. */
export const anchorOf = (question: string): string => question.toLowerCase().match(/[a-z0-9]+/g)?.join("-") ?? "";

export const faqGroups: readonly { title: string; answers: readonly Answer[] }[] = [
  {
    title: "Making the icon",
    answers: [
      {
        q: "Why does my icon look blurry at 16 pixels?",
        a: "A 16 pixel icon has 256 pixels in total. Thin strokes, fine detail and several letters end up smaller than one pixel, and wide padding makes them smaller still. What covers only a part of a pixel turns grey. FaviconForge moves the mark by less than a pixel so that its edges fall on the grid. The 16 px check names what is left and offers a simplified small version: one letter, the heaviest weight, no padding or no border. Larger icons keep your full design.",
      },
      {
        q: "Can I paint the pixels myself?",
        a: "Yes, for the 16 and the 32 pixel version. Open one of them in the generator and use the pencil, the eraser, the fill or the colour picker. A mirror paints both halves at once. The painted pixels go into favicon.ico, the PNG files and favicon.svg. Those in the colour of the letters or of the background change with the design later on, all others keep the colour you gave them.",
      },
      {
        q: "What kind of image should I upload?",
        a: "A square PNG or SVG of your mark on its own, without a tagline, at 512 pixels or larger. SVG is best because it stays sharp at every size. PNG, JPEG, WebP, AVIF, GIF and BMP work too, and transparency is kept. From an ICO file the largest picture is used.",
      },
      {
        q: "Can I use an emoji as my favicon?",
        a: "Yes. Pick or paste any emoji and it is drawn with your device's emoji font. The PNG and ICO files look exactly like your preview everywhere. The SVG version contains the character itself, so each visitor sees their own platform's artwork. Emoji artwork belongs to the vendor of the font (Apple, Google, Microsoft and others), so check its licence before using it as a brand mark.",
      },
      {
        q: "Which fonts can I use? Can I upload my own?",
        a: "Seven open-source fonts are built in: Inter, Poppins, Playfair Display, Roboto Slab, JetBrains Mono, Bebas Neue and Pacifico. Their licences (the SIL Open Font License, and the Apache License for Roboto Slab) allow icons for commercial use. You cannot upload a font. If your logo uses another typeface, export it as an SVG or PNG and use it as a picture.",
      },
      {
        q: "How does the dark version work?",
        a: "favicon.svg can hold a second set of colours with a rule that switches to it when the browser uses a dark theme. Browsers such as Chrome, Edge and Firefox follow it. PNG and ICO files have no such rule, so browsers that take those always show the light version.",
      },
    ],
  },
  {
    title: "The files",
    answers: [
      {
        q: "Which files do I get?",
        a: "You get favicon.ico with 16, 32 and 48 px images, PNGs in those sizes and a 180 px apple-touch-icon.png. For installed apps you get icon-192.png and icon-512.png, each with a maskable version. The package includes site.webmanifest and head.html. Text, emoji and SVG designs can also include favicon.svg. Download the ZIP or pick individual files.",
      },
      {
        q: "Do I really need all of those files?",
        a: "For a simple site, favicon.ico, favicon.svg and apple-touch-icon.png are enough. Take the lines for the other files out of the snippet then. The 192 and 512 pixel icons and the manifest matter when people add your site to an Android home screen or install it as an app. Unused files do no harm, because browsers only download the one they need.",
      },
      {
        q: "Why does favicon.ico contain three sizes?",
        a: "An ICO file is a container. Browsers and Windows pick the image that fits best: 16 pixels for a tab, 32 for high-density screens and the taskbar, 48 for shortcuts. Packing all three means none of them has to be stretched or squashed.",
      },
      {
        q: "When do I get an SVG favicon?",
        a: "You can include favicon.svg when you use text, an emoji or an SVG image. Characters in the bundled fonts become outlines. Other characters and emoji use the visitor’s system fonts and may look different. For PNG, JPEG or WebP images, browsers use the ICO and PNG files.",
      },
      {
        q: "What is a maskable icon and what is the safe zone?",
        a: "Android launchers cut icons into their own shape: a circle on one phone, a rounded square on another. A maskable icon fills the whole canvas with background and keeps the important part inside a centred circle that covers 80% of the width, called the safe zone. FaviconForge shrinks your mark to fit it automatically and shows the zone in the Android preview.",
      },
      {
        q: "What happens to a transparent background on an iPhone?",
        a: "iOS fills transparent areas with black, and Android masks cut into them. To avoid both, the apple-touch-icon and the maskable icons are always opaque: if your design has no background they get a white one. The browser favicons stay transparent.",
      },
    ],
  },
  {
    title: "On your site",
    answers: [
      {
        q: howToAdd,
        a: "Copy the files to the root folder of your site and paste the snippet into the head of your pages. If the files live in another folder, set that folder in the generator, under Site: the paths in the snippet and in the manifest then lead there. For Next.js, use the “ZIP for Next.js” download: it is laid out for the app directory, where Next.js writes the tags itself.",
      },
      {
        q: "I replaced my favicon but the old one still shows. Why?",
        a: "Browsers cache favicons aggressively. Reload the page with Ctrl+Shift+R (Cmd+Shift+R on a Mac), or open the icon's address directly and reload it there. If it still does not change, add a version to the link, for example favicon.ico?v=2.",
      },
      {
        q: "How do I tell my test site from the live one?",
        a: "Switch on the badges for test sites in the generator. You get a second and a third set of the same icons, with a coloured corner, a bar or a dot, in folders named staging and local. A short script in head.html picks the right folder by the address of the page. For Next.js there is a setting instead.",
      },
      {
        q: "What can I do with my old favicon.ico?",
        a: "Drop it on the inspector. It shows every picture in the file with its size and colours, says which sizes a website needs today, and names what is wrong. ZIP files with a whole set of icons work as well. From there you can make the missing sizes in the generator.",
      },
      {
        q: "Can I change the icon again later?",
        a: "Yes. The ZIP has a folder named design in it. Drop the ZIP on the home page or on the generator and you go on where you stopped. On another computer change to the new design first, with the button at the top.",
      },
    ],
  },
  {
    title: "Cost and privacy",
    answers: [
      {
        q: "Is FaviconForge free?",
        a: "Yes. There is no account, no trial, no watermark and no limit on how many icons you make. There are no paid tiers and no ads.",
      },
      {
        q: "Are my images uploaded to a server?",
        a: "No. Your image is read and drawn inside your browser, and the files are built there too. Nothing is sent to a server, stored in a database or shared with anyone. Once the page has loaded you can go offline and keep working.",
      },
      {
        q: "Is my design saved?",
        a: "Yes, in this browser. The design, the pixels you painted, your picture and the site details are kept on this device, so they are still there on your next visit. The icon on the home page is kept as well. Nothing is sent anywhere. “Start over” takes you back to the first icon, and the privacy page has a button that deletes everything that is kept, in both designs.",
      },
    ],
  },
];
