// The glass bubbles share the same Figma proportions. A soft radial shade
// reproduces their inner rim with gradients supported on web and native.
function glassBubble(name: string, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 85 85" fill="none">
  <defs>
    <linearGradient id="${name}-base" x1="12.75" y1="0" x2="72.25" y2="85" gradientUnits="userSpaceOnUse">
      <stop stop-color="white" stop-opacity=".5"/>
      <stop offset="1" stop-color="white" stop-opacity=".12"/>
    </linearGradient>
    <radialGradient id="${name}-shade" cx="42.5" cy="51" r="53" gradientUnits="userSpaceOnUse">
      <stop offset=".42" stop-color="#14463c" stop-opacity="0"/>
      <stop offset=".72" stop-color="#14463c" stop-opacity=".045"/>
      <stop offset="1" stop-color="#14463c" stop-opacity=".16"/>
    </radialGradient>
    <radialGradient id="${name}-rim" cx="42.5" cy="42.5" r="42.5" gradientUnits="userSpaceOnUse">
      <stop offset=".72" stop-color="white" stop-opacity="0"/>
      <stop offset="1" stop-color="white" stop-opacity=".35"/>
    </radialGradient>
    <radialGradient id="${name}-light" cx="33.5" cy="8.5" r="39.6611" gradientUnits="userSpaceOnUse">
      <stop stop-color="white" stop-opacity=".85"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="42.5" cy="42.5" r="42.5" fill="url(#${name}-base)"/>
  <circle cx="42.5" cy="42.5" r="42.5" fill="url(#${name}-shade)"/>
  <circle cx="42.5" cy="42.5" r="42.5" fill="url(#${name}-rim)"/>
  <circle cx="42.5" cy="42.5" r="42.5" fill="url(#${name}-light)"/>
  <circle cx="42.5" cy="42.5" r="41.6611" stroke="white" stroke-opacity=".75" stroke-width="1.5"/>
</svg>`;
}

const foilStops = `<stop stop-color="#A3AFC0"/>
<stop offset="0.166667" stop-color="#E0E6EE"/>
<stop offset="0.333333" stop-color="#C8E9EF"/>
<stop offset="0.5" stop-color="#F6F4F8"/>
<stop offset="0.666667" stop-color="#D1C9E9"/>
<stop offset="0.833333" stop-color="#EFF4F9"/>
<stop offset="1" stop-color="#AEBECF"/>`;

// The early route previews show the attendee robot standing on a map marker.
const routeAvatar = { xml: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 220">
  <ellipse cx="85" cy="203" rx="84" ry="15" fill="#b5b1d2" stroke="white" stroke-width="4"/>
  <ellipse cx="85" cy="200" rx="73" ry="9" fill="none" stroke="white" stroke-width="1.3"/>
  <g fill="none" stroke="#343748" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M69 139l-26 26m68-26 25 26m-59 10v22m26-22v22M61 52L47 18m70 34 16-34m-44 6V9"/>
    <g fill="#ffd553"><circle cx="47" cy="18" r="7"/><circle cx="133" cy="18" r="7"/></g>
    <rect x="80" y="18" width="19" height="16" rx="4" fill="#fff8ed"/>
    <rect x="64" y="124" width="52" height="54" rx="18" fill="#304c79"/>
    <path d="M44 83c0-28 20-48 46-48s46 20 46 48" stroke-width="6"/>
    <ellipse cx="90" cy="85" rx="39" ry="41" fill="#fff8ed"/>
    <g fill="#304c79"><rect x="43" y="76" width="13" height="21" rx="5"/><rect x="124" y="76" width="13" height="21" rx="5"/></g>
    <path d="M78 99q12 13 24 0" stroke-width="3"/>
  </g>
  <g fill="#343748"><circle cx="77" cy="85" r="3.4"/><circle cx="103" cy="85" r="3.4"/></g>
</svg>` };

export const homeVectorIcons = {
  a12ezg4piirn17: routeAvatar,
  a1xo45571nxq9iv: routeAvatar,
  // One pack
  a1397706kp83c: { xml: `<svg width="45" height="31" viewBox="0 0 45 31" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="14.625" y="5.25684" width="15.75" height="22.0864" rx="2.375" fill="url(#paint0_linear_355_9476)" stroke-width="1.25" stroke="#0753AA"/>
  <defs>
    <linearGradient id="paint0_linear_355_9476" x1="14.6018" y1="9.30069" x2="32.2235" y2="17.5879" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
  </defs>
</svg>` },
  // Two packs
  a1ytwmq21136foe: { xml: `<svg width="45" height="31" viewBox="0 0 45 31" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M8.32931 7.05662L18.9545 4.20961C20.2215 3.87012 21.5238 4.622 21.8633 5.88899L26.3503 22.6346C26.6897 23.9016 25.9379 25.2039 24.6709 25.5434L14.0457 28.3904C12.7787 28.7299 11.4764 27.978 11.1369 26.711L6.64994 9.96539C6.31045 8.6984 7.06233 7.3961 8.32931 7.05662Z" fill="url(#paint0_linear_355_9478)" stroke-width="1.25" stroke="#0753AA"/>
  <path d="M24.0012 4.46958L34.8341 6.37971C36.1258 6.60748 36.9883 7.83929 36.7606 9.13104L33.7501 26.204C33.5224 27.4958 32.2905 28.3583 30.9988 28.1305L20.1659 26.2204C18.8742 25.9926 18.0116 24.7608 18.2394 23.4691L21.2498 6.39608C21.4776 5.10433 22.7094 4.24181 24.0012 4.46958Z" fill="url(#paint1_linear_355_9478)" stroke-width="1.25" stroke="#0753AA"/>
  <defs>
    <linearGradient id="paint0_linear_355_9478" x1="7.05945" y1="11.5834" x2="26.2256" y2="15.0273" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
    <linearGradient id="paint1_linear_355_9478" x1="20.9372" y1="8.03555" x2="36.8521" y2="19.2568" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
  </defs>
</svg>` },
  // Three packs
  a1lbrkx012zox60: { xml: `<svg width="45" height="31" viewBox="0 0 45 31" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M4.55481 7.80392L14.8914 4.0417C16.124 3.59308 17.4869 4.2286 17.9355 5.46117L23.8649 21.752C24.3135 22.9846 23.678 24.3475 22.4454 24.7961L12.1088 28.5583C10.8762 29.0069 9.51335 28.3714 9.06473 27.1388L3.13534 10.848C2.68672 9.61542 3.32224 8.25254 4.55481 7.80392Z" fill="url(#paint0_linear_355_9481)" stroke-width="1.25" stroke="#0753AA"/>
  <rect x="14.625" y="5.25684" width="15.75" height="22.0864" rx="2.375" fill="url(#paint1_linear_355_9481)" stroke-width="1.25" stroke="#0753AA"/>
  <path d="M29.6818 4.09776L40.1434 7.49694C41.3909 7.90227 42.0736 9.24214 41.6682 10.4896L36.311 26.9775C35.9057 28.225 34.5658 28.9077 33.3183 28.5023L22.8567 25.1031C21.6092 24.6978 20.9265 23.3579 21.3319 22.1105L26.6891 5.6226C27.0944 4.37512 28.4343 3.69243 29.6818 4.09776Z" fill="url(#paint2_linear_355_9481)" stroke-width="1.25" stroke="#0753AA"/>
  <defs>
    <linearGradient id="paint0_linear_355_9481" x1="3.68431" y1="12.4241" x2="23.0776" y2="14.1846" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
    <linearGradient id="paint1_linear_355_9481" x1="14.6018" y1="9.30069" x2="32.2235" y2="17.5879" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
    <linearGradient id="paint2_linear_355_9481" x1="26.1513" y1="7.2026" x2="40.3496" y2="20.5296" gradientUnits="userSpaceOnUse">
      ${foilStops}
    </linearGradient>
  </defs>
</svg>` },
  // Down chevron
  a15j9e3dqri6n: { xml: `<svg width="44" height="30" viewBox="0 0 44 30" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M9 5L22 15L35 5M14 17L22 24L30 17" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</svg>` },
  // Friends bubble
  a1ness5sziq1ca: { xml: glassBubble('friends', 58) },
  // Scan bubble
  adichxh1wr1oul: { xml: glassBubble('scan', 85) },
  // Schedule bubble
  axbq5snu74ohh: { xml: glassBubble('schedule', 58) },
  // Friends
  a176e9021t6frv8: { xml: `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M14.0001 8.16667C14.0001 10.744 11.9107 12.8333 9.33341 12.8333C6.75609 12.8333 4.66675 10.744 4.66675 8.16667C4.66675 5.58934 6.75609 3.5 9.33341 3.5C11.9107 3.5 14.0001 5.58934 14.0001 8.16667Z" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M24.5 9.33337C24.5 11.2664 22.933 12.8334 21 12.8334C19.067 12.8334 17.5 11.2664 17.5 9.33337C17.5 7.40038 19.067 5.83337 21 5.83337C22.933 5.83337 24.5 7.40038 24.5 9.33337Z" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M1.16675 25.6667V22.1667C1.16675 20.0007 2.02716 17.9235 3.55871 16.392C5.09026 14.8604 7.16748 14 9.33341 14C11.4993 14 13.5766 14.8604 15.1081 16.392C16.6397 17.9235 17.5001 20.0007 17.5001 22.1667V25.6667M18.6667 16.3333C19.6787 16.1622 20.7159 16.2156 21.7049 16.4899C22.6938 16.7642 23.6104 17.2526 24.3896 17.9205C25.1689 18.5884 25.7917 19.4195 26.214 20.3549C26.6363 21.2903 26.8478 22.3071 26.8334 23.3333V25.6667" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</svg>` },
  // QR scanner
  agcdyae15t619a: { xml: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 4.5H13.5C14.3284 4.5 15 5.17157 15 6V13.5C15 14.3284 14.3284 15 13.5 15H6C5.17157 15 4.5 14.3284 4.5 13.5V6C4.5 5.17157 5.17157 4.5 6 4.5Z" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M22.5 4.5H30C30.8284 4.5 31.5 5.17157 31.5 6V13.5C31.5 14.3284 30.8284 15 30 15H22.5C21.6716 15 21 14.3284 21 13.5V6C21 5.17157 21.6716 4.5 22.5 4.5Z" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M6 21H13.5C14.3284 21 15 21.6716 15 22.5V30C15 30.8284 14.3284 31.5 13.5 31.5H6C5.17157 31.5 4.5 30.8284 4.5 30V22.5C4.5 21.6716 5.17157 21 6 21Z" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M31.5 21V25.5M21 31.5H25.5M31.5 30V31.5M21 21H25.5V25.5H21V21Z" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</svg>` },
  // Calendar
  a1t4wy7yz9m5bs: { xml: `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M7 5.83337H21C22.933 5.83337 24.5 7.40038 24.5 9.33337V21C24.5 22.933 22.933 24.5 21 24.5H7C5.067 24.5 3.5 22.933 3.5 21V9.33337C3.5 7.40038 5.067 5.83337 7 5.83337Z" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
  <path d="M8.16667 2.33337V9.33337M19.8333 2.33337V9.33337M3.5 12.8334H24.5M9.33333 17.5H11.6667M16.3333 17.5H18.6667M9.33333 21H11.6667M16.3333 21H18.6667" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" stroke="white"/>
</svg>` },
  // Open menu
  ax8bym148mc8m: { xml: `<svg width="25" height="25" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M3.125 6.25H21.875M3.125 12.5H21.875M3.125 18.75H21.875" stroke-width="1.875" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
  // Event chevron
  adopfe1bw7nnm: { xml: `<svg width="12" height="18" viewBox="0 0 12 18" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 3L9 9L3 15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke="#438FF0"/>
</svg>` },
  // Schedule menu
  a18wmrvo1md55s4: { xml: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 5H18C19.1046 5 20 5.89543 20 7V19C20 20.1046 19.1046 21 18 21H6C4.89543 21 4 20.1046 4 19V7C4 5.89543 4.89543 5 6 5Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
  <path d="M4 10H20M8 3V7M16 3V7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
  // Friends menu
  a12uubkl1csi8kz: { xml: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 8C12 9.65685 10.6569 11 9 11C7.34315 11 6 9.65685 6 8C6 6.34315 7.34315 5 9 5C10.6569 5 12 6.34315 12 8Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
  <path d="M3 21V18C3 16.4087 3.63214 14.8826 4.75736 13.7574C5.88258 12.6321 7.4087 12 9 12C10.5913 12 12.1174 12.6321 13.2426 13.7574C14.3679 14.8826 15 16.4087 15 18V21M16 5C16.7956 5 17.5587 5.31607 18.1213 5.87868C18.6839 6.44129 19 7.20435 19 8C19 8.79565 18.6839 9.55871 18.1213 10.1213C17.5587 10.6839 16.7956 11 16 11M17 14C18.1464 14.2338 19.1745 14.8621 19.9054 15.7757C20.6362 16.6893 21.0236 17.8303 21 19V21" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
  // Cards menu
  a1edlck3dt6wqp: { xml: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M9 5H18C19.1046 5 20 5.89543 20 7V19C20 20.1046 19.1046 21 18 21H9C7.89543 21 7 20.1046 7 19V7C7 5.89543 7.89543 5 9 5Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
  <path d="M5 17H4V3H17" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
  // Profile menu
  a1uq3h7b46fpq7: { xml: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
  <path d="M4 21V18C4 15.8783 4.84285 13.8434 6.34315 12.3431C7.84344 10.8429 9.87827 10 12 10C14.1217 10 16.1566 10.8429 17.6569 12.3431C19.1571 13.8434 20 15.8783 20 18V21H4Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
  // Settings menu
  a1mj3tf2731eyw: { xml: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M11.96 3.66H13.62L14.201 5.818L15.861 6.565L17.853 5.486L20.094 7.727L19.015 9.719L19.762 11.379L21.92 11.96V13.62L19.762 14.201L19.015 15.861L20.094 17.853L17.853 20.094L15.861 19.015L14.201 19.762L13.62 21.92H10.3L9.719 19.762L8.059 19.015L6.067 20.094L3.826 17.853L4.905 15.861L4.158 14.201L2 13.62V10.3L4.158 9.719L4.905 8.059L3.826 6.067L6.067 3.826L8.059 4.905L9.719 4.158L10.3 2H13.62" stroke-width="1.494" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
  <path d="M15.5 12C15.5 13.933 13.933 15.5 12 15.5C10.067 15.5 8.5 13.933 8.5 12C8.5 10.067 10.067 8.5 12 8.5C13.933 8.5 15.5 10.067 15.5 12Z" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="#293F68"/>
</svg>` },
} satisfies Record<string, { xml: string }>;
