// Logos. The first works on light backgrounds, the second on dark ones.
// The navbar swaps between them as the page behind it changes.
export const logoOnLight =
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1797928517/Black_-text_uz4ov6.svg";
export const logoOnDark =
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1797928516/White_-text_arxtru.svg";

// Sample photos. picsum.photos always loads, so the layout is easy to judge.
// Swap `photo()` for your own files or Unsplash URLs whenever you're ready:
//   const photo = (name) => `/images/${name}.jpg`;
export const photo = (seed, w = 800, h = 1000) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

// Full-screen menu: label, link target, and the preview shown on hover.
// "#how" only works on the Idia page; on /wall and /stats it has to point back to "/idia#how".
export const HOME = "/idia";
export const toHome = (href) => (href.startsWith("#") && window.location.pathname.replace(/\/+$/, "") !== HOME ? `${HOME}${href}` : href);

export const menuLinks = [
  { label: "How it works", href: "#editor" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "The Wall", href: "/wall/shame" },
];