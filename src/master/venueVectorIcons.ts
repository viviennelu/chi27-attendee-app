// The map and check-in controls use the geometry and colors of the master Figma scenes.
function icon(width: number, height: number, shapes: string) {
  return { xml: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${shapes}</svg>` };
}

function overviewEye(color: string) {
  return icon(44, 44, `<circle cx="22" cy="22" r="22" fill="${color}"/>
    <path d="M12 22C18.6667 13.3333 25.3333 13.3333 32 22C25.3333 30.6667 18.6667 30.6667 12 22Z" stroke="white" stroke-width="1.7"/>
    <circle cx="22" cy="22" r="3.5" stroke="white" stroke-width="1.7"/>`);
}

function routeArrows(color: string) {
  return icon(49, 20, `<path fill="${color}" d="M1 3L15 10L1 17C4.33333 12.3333 4.33333 7.66667 1 3ZM17 3L31 10L17 17C20.3333 12.3333 20.3333 7.66667 17 3ZM33 3L47 10L33 17C36.3333 12.3333 36.3333 7.66667 33 3Z"/>`);
}

function addSchedule(size: number, halfPlus: number) {
  const center = size / 2;
  return icon(size, size, `<circle cx="${center}" cy="${center}" r="${center}" fill="#30458C"/>
    <path d="M${center} ${center - halfPlus}v${2 * halfPlus}M${center - halfPlus} ${center}h${2 * halfPlus}" stroke-width="2.08333" stroke-linecap="round" stroke="white"/>`);
}

function mapSign(width: number, height: number, path: string, weight: number, roundCaps = false) {
  return icon(width, height, `<rect width="${width}" height="${height}" rx="${width * 5 / 24}" ry="${height * 5 / 24}" fill="#5078DF"/>
    <path d="${path}" stroke="white" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="${roundCaps ? "round" : "butt"}"/>`);
}

const locationPin = icon(10.5, 13.875, `<path fill="#5B8DEF" d="M5.25 13.875S10.5 9.225 10.5 5.25a5.25 5.25 0 1 0-10.5 0c0 3.975 5.25 8.625 5.25 8.625Z"/>
  <circle cx="5.25" cy="5.25" r="1.875" fill="#26272B"/>`);

// Preserve the modules of the original profile QR in a single vector path.
const profileQr = icon(25, 25, `<rect width="25" height="25" fill="white"/>
  <path fill="#243C66" d="M2 2h8v1h-8zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h7v1h-7z
    M2 3h1v1h-1zM8 3h1v1h-1zM11 3h3v1h-3zM16 3h1v1h-1zM22 3h1v1h-1z
    M2 4h1v1h-1zM4 4h3v1h-3zM8 4h2v1h-2zM12 4h2v1h-2zM16 4h1v1h-1zM18 4h3v1h-3zM22 4h1v1h-1z
    M2 5h1v1h-1zM4 5h3v1h-3zM8 5h1v1h-1zM11 5h1v1h-1zM14 5h3v1h-3zM18 5h3v1h-3zM22 5h1v1h-1z
    M2 6h1v1h-1zM4 6h3v1h-3zM8 6h2v1h-2zM14 6h3v1h-3zM18 6h3v1h-3zM22 6h1v1h-1z
    M2 7h1v1h-1zM8 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h2v1h-2zM22 7h1v1h-1z
    M2 8h7v1h-7zM16 8h7v1h-7z
    M2 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM12 9h1v1h-1zM14 9h1v1h-1zM16 9h1v1h-1zM19 9h1v1h-1zM21 9h1v1h-1z
    M4 10h3v1h-3zM11 10h3v1h-3zM18 10h3v1h-3z
    M2 11h1v1h-1zM5 11h2v1h-2zM9 11h1v1h-1zM12 11h2v1h-2zM16 11h1v1h-1zM19 11h2v1h-2z
    M4 12h1v1h-1zM7 12h2v1h-2zM11 12h1v1h-1zM14 12h2v1h-2zM18 12h1v1h-1zM21 12h2v1h-2z
    M2 13h1v1h-1zM7 13h3v1h-3zM14 13h3v1h-3zM21 13h2v1h-2z
    M4 14h1v1h-1zM6 14h1v1h-1zM8 14h1v1h-1zM11 14h1v1h-1zM13 14h1v1h-1zM15 14h1v1h-1zM18 14h1v1h-1zM20 14h1v1h-1zM22 14h1v1h-1z
    M2 16h8v1h-8zM12 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h1v1h-1zM21 16h1v1h-1z
    M2 17h1v1h-1zM8 17h1v1h-1zM11 17h3v1h-3zM18 17h3v1h-3z
    M2 18h1v1h-1zM4 18h3v1h-3zM8 18h2v1h-2zM12 18h2v1h-2zM16 18h1v1h-1zM19 18h2v1h-2z
    M2 19h1v1h-1zM4 19h3v1h-3zM8 19h1v1h-1zM11 19h1v1h-1zM14 19h2v1h-2zM18 19h1v1h-1zM21 19h2v1h-2z
    M2 20h1v1h-1zM4 20h3v1h-3zM8 20h2v1h-2zM14 20h3v1h-3zM21 20h2v1h-2z
    M2 21h1v1h-1zM8 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM15 21h1v1h-1zM18 21h1v1h-1zM20 21h1v1h-1zM22 21h1v1h-1z
    M2 22h7v1h-7z"/>`);

export const venueVectorIcons = {
  // Venue overview, route and schedule actions.
  a1ljj51m1r0vlwm: overviewEye("#344A78"),
  acaffww1xaslgc: overviewEye("#A2426F"),
  ag1thdrsa64n3: routeArrows("#4385FF"),
  asz2yp414dh69m: routeArrows("#E99A19"),
  a1e7vgdg1b0usi8: icon(64, 40, `<path d="M19 29L32 18L45 29M23 17L32 9L41 17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>`),
  awar9k21h4bk0a: addSchedule(36, 35 / 6),
  a1d4r2etqjwyk3: addSchedule(26, 49 / 12),

  // Room facilities at full map and overview sizes.
  a1uv9nx4242z08: mapSign(20, 20, "M3.3333 15.8333H7.5V11.6667H11.6667V7.5H16.6667", 2),
  a10s9j088hcfxu: mapSign(20, 20, "M9.1667 7.5L6.6667 5L4.1667 7.5M6.6667 5V15M15.8333 12.5L13.3333 15L10.8333 12.5M13.3333 15V5", 1.5, true),
  a7d0nop1ib8bpd: mapSign(15.3, 10, "M2.55 7.9167H5.7375V5.8333H8.925V3.75H12.75", 1.53),
  a1sygz6c3edhta: mapSign(15.3, 10, "M7.0125 3.75L5.1 2.5L3.1875 3.75M5.1 2.5V7.5M12.1125 6.25L10.2 7.5L8.2875 6.25M10.2 7.5V2.5", 1.1475, true),
  ancbdbp51ma0l: icon(17, 17, `<rect x=".7" y=".7" width="15.6" height="15.6" rx="3" fill="#283357" stroke="#A5B7E7"/>
    <path d="M3 12H6V9H9V6H13" stroke="white" stroke-width="1.5"/>`),
  a1vzd1qj1kwj5ez: icon(48, 25, `<rect width="48" height="25" rx="5" fill="#527DE1"/>
    <path d="M24 4V21" stroke="white" opacity=".65"/>
    <g fill="white"><circle cx="12" cy="6" r="2.5"/><circle cx="36" cy="6" r="2.5"/>
    <path d="M9 10H15L16 16H14V22H11V16H8L9 10ZM33 10H39L42 17H38V22H35V17H30L33 10Z"/></g>`),

  // Photo picker in check-in and Connections, and the printed profile QR.
  a1vnpo98inzi1a: icon(26, 26, `<rect x="3.25" y="3.25" width="19.5" height="19.5" rx="3.25" stroke-width="2.16667" stroke="white"/>
    <circle cx="8.66667" cy="8.66667" r="2.16667" fill="white"/>
    <path d="M4.3333 19.5L10.8333 13L15.1667 17.3333L18.4167 14.0833L22.75 19.5" stroke-width="2.16667" stroke="white"/>`),
  asobtzw1xeu0gu: profileQr,

  // Session pins, topic dots and reward badge in the map zoom transition.
  a1ifaxm71lsjagt: locationPin,
  a1vrbrha1pm0fto: locationPin,
  a15f4fc28o6nm8: icon(5.6, 5.6, `<circle cx="2.8" cy="2.8" r="2.8" fill="#5B8DEF"/>`),
  aey4m8jywvrqf: icon(5.6, 5.6, `<circle cx="2.8" cy="2.8" r="2.8" fill="#F5C542"/>`),
  a1lwa2jg192kmks: icon(36, 36, `<circle cx="18" cy="18" r="18" fill="white" fill-opacity=".7"/>`),
  aoalsly146f6mm: icon(25, 25, `<circle cx="12.5" cy="12.5" r="12.5" fill="white"/>`),
  aawbumf127emod: icon(10.7, 10.15, `<path fill="#5B5B5B" d="M5.35 0L7 3.35L10.7 3.9L8 6.5L8.65 10.15L5.35 8.4L2.05 10.15L2.7 6.5L0 3.9L3.7 3.35Z"/>`),
} satisfies Record<string, { xml: string }>;
