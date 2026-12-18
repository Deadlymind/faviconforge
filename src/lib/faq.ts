export const faqs: { q: string; a: string }[] = [
  {
    q: "Is FaviconForge free?",
    a: "Yes. There is no account, no trial, no watermark and no limit on how many icons you make. There are no paid tiers and no ads.",
  },
  {
    q: "Are my images uploaded to a server?",
    a: "No. Your image is read and drawn inside your browser, and the files are built there too. Nothing is sent to a server, stored in a database or shared with anyone. Once the page has loaded you can go offline and keep working.",
  },
  {
    q: "Which files do I get?",
    a: "favicon.ico with 16, 32 and 48 pixel images, PNG favicons at 16, 32 and 48 pixels, apple-touch-icon.png at 180 pixels, icon-192.png and icon-512.png for installed web apps, maskable versions of both, site.webmanifest, a head.html snippet and, when your design is vector or text, favicon.svg. You can download everything as a ZIP or take single files.",
  },
  {
    q: "Do I really need all of those files?",
    a: "For a simple site, favicon.ico, apple-touch-icon.png and the snippet are enough. The 192 and 512 pixel icons and the manifest matter when people add your site to an Android home screen or install it as an app. Unused files do no harm, because browsers only download the one they need.",
  },
  {
    q: "Why does favicon.ico contain three sizes?",
    a: "An ICO file is a container. Browsers and Windows pick the image that fits best: 16 pixels for a tab, 32 for high-density screens and the taskbar, 48 for shortcuts. Packing all three means none of them has to be stretched or squashed.",
  },
  {
    q: "What is a maskable icon and what is the safe zone?",
    a: "Android launchers cut icons into their own shape: a circle on one phone, a rounded square on another. A maskable icon fills the whole canvas with background and keeps the important part inside a centred circle that covers 80% of the width, called the safe zone. FaviconForge shrinks your mark to fit it automatically and shows the zone in the Android preview.",
  },
  {
    q: "Why does my icon look blurry at 16 pixels?",
    a: "A 16 pixel icon has 256 pixels in total. Thin strokes, several letters, generous padding and fine detail all end up smaller than one pixel and get averaged into grey. The 16 px check points out which of these is happening and offers a simplified small version: one letter, the heaviest weight, no padding or no border. Larger icons keep your full design.",
  },
  {
    q: "When do I get an SVG favicon?",
    a: "When the design can be described as shapes: text, an emoji or an uploaded SVG. Text is converted to outlines, so the SVG does not depend on any font being installed. A photo or PNG has no vector form, so those designs come without favicon.svg and browsers use the ICO and PNG files instead.",
  },
  {
    q: "Can I use an emoji as my favicon?",
    a: "Yes. Pick or paste any emoji and it is drawn with your device's emoji font. The PNG and ICO files look exactly like your preview everywhere. The SVG version contains the character itself, so each visitor sees their own platform's artwork. Emoji artwork belongs to the vendor of the font (Apple, Google, Microsoft and others), so check its licence before using it as a brand mark.",
  },
  {
    q: "Which fonts can I use? Can I upload my own?",
    a: "Seven open-source fonts are built in: Inter, Poppins, Playfair Display, Roboto Slab, JetBrains Mono, Bebas Neue and Pacifico. They are licensed under the SIL Open Font License, so icons made with them are free to use commercially. Font upload is not supported. If your logo uses another typeface, export it as an SVG or PNG and use the image source.",
  },
  {
    q: "What kind of image should I upload?",
    a: "A square PNG or SVG of your mark on its own, without a tagline, at 512 pixels or larger. SVG is best because it stays sharp at every size. PNG, JPEG and WebP all work, and transparency is kept.",
  },
  {
    q: "How do I add the icons to my site?",
    a: "Copy the files to the root folder of your site and paste the snippet into the head of your pages. If the files live in another folder, set that folder in the generator and the paths in the snippet and manifest are updated. For Next.js, use the “ZIP for Next.js” download: it is laid out for the app directory, where Next.js writes the tags itself.",
  },
  {
    q: "I replaced my favicon but the old one still shows. Why?",
    a: "Browsers cache favicons aggressively. Reload the page with Ctrl+Shift+R (Cmd+Shift+R on a Mac), or open the icon's address directly and reload it there. If it still does not change, add a version to the link, for example favicon.ico?v=2.",
  },
  {
    q: "What happens to a transparent background on an iPhone?",
    a: "iOS fills transparent areas with black, and Android masks cut into them. To avoid both, the apple-touch-icon and the maskable icons are always opaque: if your design has no background they get a white one. The browser favicons stay transparent.",
  },
  {
    q: "Is my design saved?",
    a: "Your colour, shape and text settings are kept in this browser's local storage so they are still there on your next visit. Uploaded images are never stored. Use “Start over” to reset the design, or clear the site's data in your browser settings.",
  },
];
