// Everything the home page says and shows, in one place.

export const APP_URL = "https://app.asha.com.ng";

// Ask Cloudinary for a right-sized, modern-format copy instead of the full original.
const opt = (url, w = 900) => url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${w}/`);

const P = [
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820815/asha-19-1080p_vu2eaw.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820822/DSC01572.jpg_lh5yjb.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820823/DSC01457.jpg_s0barc.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820828/WhatsApp_Image_2026-11-27_at_7.47.29_PM_1_j6qf32.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795675966/25-asha-__2_-2K_hk4yn9.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820815/asha-DSC09531_jpg-720p_tno41k.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795820815/asha-DSC09531_jpg-720p_tno41k.jpg",
  // From here needs real pictures
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795676013/36-asha-Spider-Man-2K_xic9ga.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795675993/31-asha-dogflower-2K_r1wlnc.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795675970/26-asha-__3_-2K_agz8rh.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795676009/35-asha-red-2K_gxdfem.jpg",
  "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1795675918/13-asha-signature_edit_free_raws_-_IMG_9305-2K_qyhmm2.jpg",
];

/* ---------- the pictures in the scroll demo ----------
   before: a RAW (.dng) on Cloudinary. Browsers cannot show a .dng, so we ask for a .jpg of it (the extension is what picks
           the output format).
   after:  the real export of that photo from the app (1080p).
   If either fails to load, App.jsx quietly makes do (see useDemo). */
const BEFORE_ID = "v1795470650/-_credit_signatureedits.com_-_thelo-8_gd0sv7";
const AFTER_ID = "v1795549142/asha--_credit_signatureedits_com_-_thelo-8-1080p_oah4ct";
export const demoUrl = (w) => `https://res.cloudinary.com/dbrjr5zqp/image/upload/c_limit,w_${w},q_auto:good,f_jpg/${BEFORE_ID}.jpg`;
export const afterUrl = () => `https://res.cloudinary.com/dbrjr5zqp/image/upload/f_auto,q_auto/${AFTER_ID}.jpg`;
export const DEMO_FALLBACK = opt(P[6], 1400);
// stand-ins, used only when one of the two pictures cannot be loaded: a flat look and a richer look made with CSS
export const FLAT_FX = "saturate(0.55) contrast(0.82) brightness(0.94)";
export const EDIT_FX = "saturate(1.12) contrast(1.1) brightness(1.04)";

/* ---------- hero ----------
   x, y   top-left of the picture, as a % of the hero
   w      width in vw   ·   ratio = height / width   ·   r = tilt in degrees
   fly    which editor thumbnail it travels to (the lead picture travels to the big viewer, so it has none)
   m      the phone layout (same meaning). A picture with no `m` is hidden on phones.            */
export const heroCards = [
  { id: "a", src: opt(P[0]), x: 3, y: 15, w: 12, ratio: 1.3, r: -3, fly: 1, m: { x: 5, y: 12, w: 36, ratio: 1.2, r: -3 } },
  { id: "b", src: opt(P[1]), x: 15.5, y: 21, w: 9.5, ratio: 1.0, r: 2, fly: 2, m: { x: 52, y: 10, w: 40, ratio: 1.0, r: 2 } },
  { id: "c", src: opt(P[2]), x: 76, y: 9, w: 12, ratio: 1.2, r: -2, fly: 3 },
  { id: "d", src: opt(P[3]), x: 89, y: 26, w: 8.5, ratio: 1.3, r: 3, fly: 4 },
  { id: "e", src: opt(P[4]), x: 3, y: 53, w: 10.5, ratio: 1.0, r: 2, fly: null },
  { id: "lead", src: null, x: 15.5, y: 61, w: 12.5, ratio: 1.2, r: -3, fly: 0, m: { x: 6, y: 70, w: 38, ratio: 1.2, r: -3 } }, // src = the demo photo
  { id: "g", src: opt(P[5]), x: 79, y: 56, w: 12, ratio: 1.2, r: 2, fly: 5, m: { x: 54, y: 72, w: 36, ratio: 1.1, r: 2 } },
  { id: "h", src: opt(P[7]), x: 67, y: 73, w: 9, ratio: 1.0, r: -2, fly: null },
];

// the batch shown in the editor's filmstrip (index = thumbnail number; 0 is the demo photo itself)
export const batchSrc = (demoSrc) => [demoSrc, ...[1, 2, 3, 4, 5].map((k) => heroCards.find((c) => c.fly === k).src)];

/* ---------- closing section: the files fanned out ---------- */
export const fan = [
  { kind: "folder", name: "Harbor wedding", meta: "214 pictures", r: -9, y: 34 },
  { kind: "photo", src: opt(P[8], 500), name: "DSC_0412.dng", meta: "24 MB", r: -4, y: 12 },
  { kind: "photo", src: opt(P[9], 500), name: "DSC_0431.dng", meta: "26 MB", r: 0, y: 0, lock: true },
  { kind: "photo", src: opt(P[10], 500), name: "DSC_0519.dng", meta: "23 MB", r: 4, y: 12 },
  { kind: "photo", src: opt(P[11], 500), name: "Cover.jpg", meta: "Edited by Asha", r: 9, y: 34 },
];

/* ---------- pricing ----------
   A copy of the plans in the app (the app's plan list needs a login, so the website keeps its own).
   If a price or limit changes in the app, change it here too. */
export const PLANS = [
  { id: "free", label: "Free", price: 0, features: ["10 AI image processings a day", "5 projects on your desk (20 pictures each)", "Download in 720p", "Retouch tools are locked"] },
  { id: "basic", label: "Basic", price: 1500, features: ["100 AI image processings a month", "Retouch and skin tools", "25 projects on your desk (50 pictures each)", "Download in 1080p"] },
  { id: "pro", label: "Pro", price: 2500, features: ["300 AI image processings a month", "No Asha logo, retouch tools included", "50 projects, as many pictures as you like", "Download in 1080p", "Processing 5x faster than Basic"] },
  { id: "studio", label: "Studio", price: 5000, features: ["Unlimited AI image processing", "No Asha logo, retouch tools included", "150 projects, as many pictures as you like", "Download in 1080p", "Processing 10x faster than Pro"] },
];
export const naira = (n) => (n === 0 ? "₦0" : `₦${n.toLocaleString("en-NG")}`);