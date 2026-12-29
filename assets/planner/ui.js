const ICONS = {
  compass:
    '\n  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />\n  <circle cx="12" cy="12" r="10" />\n',
  "calendar-days":
    '\n  <path d="M8 2v4" />\n  <path d="M16 2v4" />\n  <rect width="18" height="18" x="3" y="4" rx="2" />\n  <path d="M3 10h18" />\n  <path d="M8 14h.01" />\n  <path d="M12 14h.01" />\n  <path d="M16 14h.01" />\n  <path d="M8 18h.01" />\n  <path d="M12 18h.01" />\n  <path d="M16 18h.01" />\n',
  route:
    '\n  <circle cx="6" cy="19" r="3" />\n  <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />\n  <circle cx="18" cy="5" r="3" />\n',
  heart:
    '\n  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />\n',
  "shopping-bag":
    '\n  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />\n  <path d="M3 6h18" />\n  <path d="M16 10a4 4 0 0 1-8 0" />\n',
  "user-round":
    '\n  <circle cx="12" cy="8" r="5" />\n  <path d="M20 21a8 8 0 0 0-16 0" />\n',
  menu: '\n  <line x1="4" x2="20" y1="12" y2="12" />\n  <line x1="4" x2="20" y1="6" y2="6" />\n  <line x1="4" x2="20" y1="18" y2="18" />\n',
  house:
    '\n  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />\n  <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />\n',
  bookmark:
    '\n  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />\n',
  "shopping-cart":
    '\n  <circle cx="8" cy="21" r="1" />\n  <circle cx="19" cy="21" r="1" />\n  <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />\n',
  sailboat:
    '\n  <path d="M22 18H2a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4Z" />\n  <path d="M21 14 10 2 3 14h18Z" />\n  <path d="M10 2v16" />\n',
  "bed-double":
    '\n  <path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8" />\n  <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" />\n  <path d="M12 4v6" />\n  <path d="M2 18h20" />\n',
  "car-front":
    '\n  <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" />\n  <path d="M7 14h.01" />\n  <path d="M17 14h.01" />\n  <rect width="18" height="8" x="3" y="10" rx="2" />\n  <path d="M5 18v2" />\n  <path d="M19 18v2" />\n',
  bus: '\n  <path d="M8 6v6" />\n  <path d="M15 6v6" />\n  <path d="M2 12h19.6" />\n  <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />\n  <circle cx="7" cy="18" r="2" />\n  <path d="M9 18h5" />\n  <circle cx="16" cy="18" r="2" />\n',
  star: '\n  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />\n',
  "messages-square":
    '\n  <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />\n  <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />\n',
  "book-open":
    '\n  <path d="M12 7v14" />\n  <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />\n',
  "list-checks":
    '\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n  <path d="M13 6h8" />\n  <path d="M13 12h8" />\n  <path d="M13 18h8" />\n',
  "clipboard-check":
    '\n  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />\n  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />\n  <path d="m9 14 2 2 4-4" />\n',
  handshake:
    '\n  <path d="m11 17 2 2a1 1 0 1 0 3-3" />\n  <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />\n  <path d="m21 3 1 11h-2" />\n  <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />\n  <path d="M3 4h8" />\n',
  map: '\n  <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />\n  <path d="M15 5.764v15" />\n  <path d="M9 3.236v15" />\n',
  "circle-help":
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />\n  <path d="M12 17h.01" />\n',
  "plane-landing":
    '\n  <path d="M2 22h20" />\n  <path d="M3.77 10.77 2 9l2-4.5 1.1.55c.55.28.9.84.9 1.45s.35 1.17.9 1.45L8 8.5l3-6 1.05.53a2 2 0 0 1 1.09 1.52l.72 5.4a2 2 0 0 0 1.09 1.52l4.4 2.2c.42.22.78.55 1.01.96l.6 1.03c.49.88-.06 1.98-1.06 2.1l-1.18.15c-.47.06-.95-.02-1.37-.24L4.29 11.15a2 2 0 0 1-.52-.38Z" />\n',
  plus: '\n  <path d="M5 12h14" />\n  <path d="M12 5v14" />\n',
  "arrow-right": '\n  <path d="M5 12h14" />\n  <path d="m12 5 7 7-7 7" />\n',
  "chevron-right": '\n  <path d="m9 18 6-6-6-6" />\n',
  "chevron-left": '\n  <path d="m15 18-6-6 6-6" />\n',
  "chevron-down": '\n  <path d="m6 9 6 6 6-6" />\n',
  check: '\n  <path d="M20 6 9 17l-5-5" />\n',
  ellipsis:
    '\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="19" cy="12" r="1" />\n  <circle cx="5" cy="12" r="1" />\n',
  pencil:
    '\n  <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />\n  <path d="m15 5 4 4" />\n',
  "share-2":
    '\n  <circle cx="18" cy="5" r="3" />\n  <circle cx="6" cy="12" r="3" />\n  <circle cx="18" cy="19" r="3" />\n  <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />\n  <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />\n',
  "map-pin":
    '\n  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />\n  <circle cx="12" cy="10" r="3" />\n',
  "users-round":
    '\n  <path d="M18 21a8 8 0 0 0-16 0" />\n  <circle cx="10" cy="8" r="5" />\n  <path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />\n',
  "clock-3":
    '\n  <circle cx="12" cy="12" r="10" />\n  <polyline points="12 6 12 12 16.5 12" />\n',
  "grip-vertical":
    '\n  <circle cx="9" cy="12" r="1" />\n  <circle cx="9" cy="5" r="1" />\n  <circle cx="9" cy="19" r="1" />\n  <circle cx="15" cy="12" r="1" />\n  <circle cx="15" cy="5" r="1" />\n  <circle cx="15" cy="19" r="1" />\n',
  x: '\n  <path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />\n',
  maximize:
    '\n  <path d="M8 3H5a2 2 0 0 0-2 2v3" />\n  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />\n  <path d="M3 16v3a2 2 0 0 0 2 2h3" />\n  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />\n',
  minimize:
    '\n  <path d="M8 3v3a2 2 0 0 1-2 2H3" />\n  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />\n  <path d="M3 16h3a2 2 0 0 1 2 2v3" />\n  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />\n',
  "locate-fixed":
    '\n  <line x1="2" x2="5" y1="12" y2="12" />\n  <line x1="19" x2="22" y1="12" y2="12" />\n  <line x1="12" x2="12" y1="2" y2="5" />\n  <line x1="12" x2="12" y1="19" y2="22" />\n  <circle cx="12" cy="12" r="7" />\n  <circle cx="12" cy="12" r="3" />\n',
  navigation: '\n  <polygon points="3 11 22 2 13 21 11 13 3 11" />\n',
  layers:
    '\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n',
  wallet:
    '\n  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />\n  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />\n',
  "wallet-cards":
    '\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2" />\n  <path d="M3 11h3c.8 0 1.6.3 2.1.9l1.1.9c1.6 1.6 4.1 1.6 5.7 0l1.1-.9c.5-.5 1.3-.9 2.1-.9H21" />\n',
  "circle-check":
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="m9 12 2 2 4-4" />\n',
  "circle-plus":
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="M8 12h8" />\n  <path d="M12 8v8" />\n',
  "calendar-plus":
    '\n  <path d="M8 2v4" />\n  <path d="M16 2v4" />\n  <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8" />\n  <path d="M3 10h18" />\n  <path d="M16 19h6" />\n  <path d="M19 16v6" />\n',
  search:
    '\n  <circle cx="11" cy="11" r="8" />\n  <path d="m21 21-4.3-4.3" />\n',
  "sliders-horizontal":
    '\n  <line x1="21" x2="14" y1="4" y2="4" />\n  <line x1="10" x2="3" y1="4" y2="4" />\n  <line x1="21" x2="12" y1="12" y2="12" />\n  <line x1="8" x2="3" y1="12" y2="12" />\n  <line x1="21" x2="16" y1="20" y2="20" />\n  <line x1="12" x2="3" y1="20" y2="20" />\n  <line x1="14" x2="14" y1="2" y2="6" />\n  <line x1="8" x2="8" y1="10" y2="14" />\n  <line x1="16" x2="16" y1="18" y2="22" />\n',
  "trash-2":
    '\n  <path d="M3 6h18" />\n  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />\n  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />\n  <line x1="10" x2="10" y1="11" y2="17" />\n  <line x1="14" x2="14" y1="11" y2="17" />\n',
  "arrow-up": '\n  <path d="m5 12 7-7 7 7" />\n  <path d="M12 19V5" />\n',
  "arrow-down": '\n  <path d="M12 5v14" />\n  <path d="m19 12-7 7-7-7" />\n',
  "sticky-note":
    '\n  <path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z" />\n  <path d="M15 3v4a2 2 0 0 0 2 2h4" />\n',
  "settings-2":
    '\n  <path d="M20 7h-9" />\n  <path d="M14 17H5" />\n  <circle cx="17" cy="17" r="3" />\n  <circle cx="7" cy="7" r="3" />\n',
  sun: '\n  <circle cx="12" cy="12" r="4" />\n  <path d="M12 2v2" />\n  <path d="M12 20v2" />\n  <path d="m4.93 4.93 1.41 1.41" />\n  <path d="m17.66 17.66 1.41 1.41" />\n  <path d="M2 12h2" />\n  <path d="M20 12h2" />\n  <path d="m6.34 17.66-1.41 1.41" />\n  <path d="m19.07 4.93-1.41 1.41" />\n',
  waves:
    '\n  <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />\n  <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />\n  <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />\n',
  "tree-palm":
    '\n  <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />\n  <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />\n  <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />\n  <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />\n',
  mountain: '\n  <path d="m8 3 4 8 5-5 5 15H2L8 3z" />\n',
  camera:
    '\n  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />\n  <circle cx="12" cy="13" r="3" />\n',
  copy: '\n  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />\n  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />\n',
  printer:
    '\n  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />\n  <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />\n  <rect x="6" y="14" width="12" height="8" rx="1" />\n',
  list: '\n  <path d="M3 12h.01" />\n  <path d="M3 18h.01" />\n  <path d="M3 6h.01" />\n  <path d="M8 12h13" />\n  <path d="M8 18h13" />\n  <path d="M8 6h13" />\n',
  "rotate-ccw":
    '\n  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n',
  mail: '\n  <rect width="20" height="16" x="2" y="4" rx="2" />\n  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />\n',
  "file-down":
    '\n  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />\n  <path d="M14 2v4a2 2 0 0 0 2 2h4" />\n  <path d="M12 18v-6" />\n  <path d="m9 15 3 3 3-3" />\n',
  "move-horizontal":
    '\n  <path d="m18 8 4 4-4 4" />\n  <path d="M2 12h20" />\n  <path d="m6 8-4 4 4 4" />\n',
  send: '\n  <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />\n  <path d="m21.854 2.147-10.94 10.939" />\n',
  save: '\n  <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />\n  <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />\n  <path d="M7 3v4a1 1 0 0 0 1 1h7" />\n',
  "map-pin-plus":
    '\n  <path d="M19.914 11.105A7.298 7.298 0 0 0 20 10a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 1.202 0 32 32 0 0 0 .824-.738" />\n  <circle cx="12" cy="10" r="3" />\n  <path d="M16 18h6" />\n  <path d="M19 15v6" />\n',
  "circle-alert":
    '\n  <circle cx="12" cy="12" r="10" />\n  <line x1="12" x2="12" y1="8" y2="12" />\n  <line x1="12" x2="12.01" y1="16" y2="16" />\n',
  info: '\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 16v-4" />\n  <path d="M12 8h.01" />\n',
  "building-2":
    '\n  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />\n  <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />\n  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />\n  <path d="M10 6h4" />\n  <path d="M10 10h4" />\n  <path d="M10 14h4" />\n  <path d="M10 18h4" />\n',
  globe:
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />\n  <path d="M2 12h20" />\n',
  earth:
    '\n  <path d="M21.54 15H17a2 2 0 0 0-2 2v4.54" />\n  <path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17" />\n  <path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05" />\n  <circle cx="12" cy="12" r="10" />\n',
  "ticket-check":
    '\n  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />\n  <path d="m9 12 2 2 4-4" />\n',
  luggage:
    '\n  <path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" />\n  <path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14" />\n  <path d="M10 20h4" />\n  <circle cx="16" cy="20" r="2" />\n  <circle cx="8" cy="20" r="2" />\n',
  plane:
    '\n  <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />\n',
};
const sample = [
  {
    n: "Plaża Nissi",
    lat: 34.987191,
    lng: 33.967576,
    names: ["Plaża Nissi", "Nissi Beach", "חוף ניסי"],
    id: 79,
  },
  {
    n: "Most Zakochanych",
    lat: 34.982752,
    lng: 34.016786,
    names: ["Most Zakochanych", "Love Bridge", "גשר האהבה"],
    id: 47,
  },
  {
    n: "Jaskinie morskie Cape Greco",
    lat: 34.968319,
    lng: 34.054638,
    names: [
      "Jaskinie morskie Cape Greco",
      "Cape Greco Sea Caves",
      "מערות הים של קייפ גרקו",
    ],
    id: 14,
  },
  {
    n: "Przylądek Cape Greko",
    lat: 34.962155,
    lng: 34.065171,
    names: ["Przylądek Cape Greko", "Cape Greco", "קייפ גרקו"],
    id: 87,
  },
];
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const i = (name) =>
  `<svg class="${name.startsWith("chevron-") || name == "arrow-right" ? "flip" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.compass}</svg>`;
const btn = (a, ic = "", txt = "", cls = "btn", title = "") =>
  `<button type="button" class="${cls}" data-a="${a}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ""}>${ic ? i(ic) : ""}${txt}</button>`;

const q = (s) => document.querySelector(s);
const lang = () =>
  ["pl", "en", "he"].indexOf(document.documentElement.lang.slice(0, 2));
const tr = (a, b, c) => [a, b, c][lang()] || b;
let worker,
  seq = 0;
const tasks = new Map(),
  cache = new Map();
function drive(points) {
  const key = JSON.stringify(points);
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  return new Promise((resolve, reject) => {
    if (!worker) {
      worker = new Worker("/assets/planner/drive.js?v=1");
      worker.onmessage = ({ data }) => tasks.get(data.id)?.(data.legs);
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
        for (const done of tasks.values()) done();
      };
    }
    const id = ++seq,
      timeout = setTimeout(() => tasks.get(id)?.(), 30000);
    tasks.set(id, (legs) => {
      clearTimeout(timeout);
      tasks.delete(id);
      if (!legs) return reject(Error("Route"));
      if (cache.size >= 20) cache.delete(cache.keys().next().value);
      cache.set(key, legs);
      resolve(legs);
    });
    worker.postMessage({ id, points });
  });
}
function plot(map, legs, layer) {
  let points = [];
  for (const leg of legs) {
    if (!leg) continue;
    points.push(...leg.line);
    for (const [color, weight] of [
      ["white", 8],
      ["#007b73", 5],
    ])
      L.polyline(leg.line, { color, weight, interactive: false }).addTo(layer);
    if (leg.gap > 90)
      for (const p of [leg.line[0], leg.line.at(-1)])
        L.circleMarker(p, {
          radius: 4,
          weight: 2,
          fillOpacity: 1,
          fillColor: "white",
          color: "#006c62",
        }).addTo(layer);
  }
  return points;
}
export function overlayRoad(map, points, markers) {
  if (points.length < 2) return;
  const layer = L.layerGroup().addTo(map);
  markers.push(layer);
  drive(points.map((p) => [p.lat, p.lng]))
    .then((legs) => {
      if (map.hasLayer(layer)) plot(map, legs, layer);
    })
    .catch(() => {});
}
let mount,
  guest,
  api,
  active = "",
  planId = "",
  lastCount = 0;
const shell = q(".planner-shell"),
  panel = shell.firstElementChild,
  side = q(".planner-sidebar");
const sections = Array.from(
  side.querySelectorAll("details.ce-sidebar-section"),
);
panel.id = "tripPanel";
const bar = document.createElement("header");
bar.className = "tripBar";
panel.prepend(bar);
function hide() {
  shell.removeAttribute("data-sheet");
  panel.removeAttribute("aria-modal");
}
function sheet(name, j) {
  const text = {
    plans: tr("Moje plany", "My trips", "התוכניות שלי"),
    new: tr("Nowy plan", "New trip", "תוכנית חדשה"),
    edit: tr("Ustawienia planu", "Trip settings", "הגדרות"),
    catalog: tr("Dodaj do planu", "Add to trip", "הוספה"),
    cost: tr("Rezerwacje podróży", "Trip bookings", "הזמנות"),
  }[name];
  bar.innerHTML =
    "<strong>" +
    text +
    '</strong><button type="button" aria-label="' +
    tr("Zamknij", "Close", "סגירה") +
    '">×</button>';
  bar.lastElementChild.onclick = hide;
  shell.dataset.sheet = name;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  sections.forEach((s, n) => {
    s.open = ["new", "plans", "edit"][n] === name;
  });
  panel.scrollTop = 0;
  bar.lastElementChild.focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !q("dialog[open], #ceLightbox:not([hidden])")) hide();
});
panel.addEventListener(
  "click",
  (e) => {
    if (
      e.target.closest(
        "[data-plan-id],#planRequestBookingBtn,[data-day-map-open]",
      )
    )
      hide();
  },
  true,
);
function viewer(node) {
  const root = node.attachShadow({ mode: "open" });
  root.innerHTML =
    '<link rel="stylesheet" href="/assets/planner/view.css?v=groups1"><div id="top"></div><div id="days"></div><div id="stage"><div id="timeline"></div><div id="geo"><div id="map" style="position:absolute;inset:0"></div><div id="tools"></div><div id="peek"></div></div></div><div id="info" role="status"></div><div id="summary"></div><div id="ideas"></div>';
  const $ = (s) => root.querySelector(s);
  let cityFilter="";
  let onClick = () => {};
  root.addEventListener("click", (e) => onClick(e));
  let map,
    layer,
    epoch = 0,
    all = false,
    selected = 0,
    extent = [],
    used = false;
  function fit() {
    if (!map) return;
    map.invalidateSize();
    let small =
      $("#geo").clientWidth < 480 && !$("#geo").classList.contains("full");
    map.fitBounds(
      extent.length
        ? extent
        : [
            [34.55, 32.27],
            [35.7, 34.59],
          ],
      {
        paddingTopLeft: [32, small ? 78 : 95],
        paddingBottomRight: [50, small ? 24 : 117],
        maxZoom: 14,
        animate: false,
      },
    );
  }
  new ResizeObserver(fit).observe($("#geo"));
  return function update(model) {
    const turn = ++epoch;
    let { days, plan, party, total, ideas, action, preview } = model;
    const d = Math.max(
        0,
        days.findIndex((y) => y.id === active),
      ),
      D = days[d];
    const day = (n) => tr("Dzień", "Day", "יום") + " " + (n + 1);
    const date = (v) =>
      v
        ? new Date(v + "T12:00:00").toLocaleDateString(
            ["pl", "en-GB", "he"][lang()] || "en",
            { day: "numeric", month: "short" },
          )
        : "";
    const add = tr("Dodaj punkt", "Add stop", "הוספת תחנה"),
      edit = tr("Edytuj plan", "Edit plan", "עריכה"),
      create = tr("Nowy plan", "New plan", "תוכנית חדשה");
    const pic = (x) =>
      x.image
        ? `<img class="thumb" src="${esc(x.image)}" alt="">`
        : '<span class="thumb row">' + i(x.icon||"map-pin") + "</span>";
    const person = party ? party.adults + party.children : 0;
    $("#top").innerHTML = preview
      ? ""
      : `<div class="between"><div class="grow"><div class="heading"><button data-a="plans"><h1>${esc(plan?.title || tr("Moje plany", "My trips", "התוכניות שלי"))}</h1>${i("chevron-down")}</button></div>${plan ? `<div class="meta"><span>${i("calendar-days")}${date(plan.start_date)} – ${date(plan.end_date)}</span><span>${i("users-round")}${person}</span><span>${i("map-pin")}${esc(plan.base_city)}</span></div>` : ""}</div><div class="actions">${plan ? btn("edit", "sliders-horizontal", '<span class="desktop">' + edit + "</span>", "btn", edit) + btn("share", "share-2", "", "square desk", tr("Udostępnij", "Share", "שיתוף")) : ""}${btn("new", "plus", '<span class="desk">' + create + "</span>", "btn primary", create)}</div></div>`;
    for (const id of ["days", "stage", "info", "summary", "ideas"])
      $("#" + id).style.display = D ? "" : "none";
    if (!D) {
      $("#top").innerHTML +=
        '<div class="empty">' +
        btn(
          plan ? "edit" : "new",
          "calendar-plus",
          plan ? edit : create,
          "btn primary",
        ) +
        "</div>";
      return;
    }
    if (selected >= D.items.length) selected = 0;
    const places=D.items.filter(x=>!x.service),services=D.items.filter(x=>x.service);
    const rows=[...places,...services];
    const name = esc(D.city || day(d));
    $("#days").innerHTML = preview
      ? ""
      : btn(
          "prev",
          "chevron-left",
          "",
          "round",
          tr("Poprzedni dzień", "Previous day", "קודם"),
        ) +
        '<div class="scroll grow">' +
        days
          .map((y, n) =>
            btn(
              "day:" + n,
              "",
              `<strong>${day(n)}</strong><small>${date(y.date)}</small>${y.items.length ? "<i></i>" : ""}`,
              "day " + (n === d ? "pick" : ""),
            ),
          )
          .join("") +
        "</div>" +
        btn(
          "next",
          "chevron-right",
          "",
          "round",
          tr("Następny dzień", "Next day", "הבא"),
        );
    const rail = $("#days .scroll");
    if (rail)
      requestAnimationFrame(() => {
        let pick = $("#days .pick");
        if (pick && rail.isConnected)
          rail.scrollLeft +=
            pick.getBoundingClientRect().left -
            rail.getBoundingClientRect().left -
            (rail.clientWidth - pick.offsetWidth) / 2;
      });
    const card = (x, j) =>
      `<div class="card ${x.service?"service":""} ${j === selected ? "sel" : ""}"><button data-a="focus:${j}" class="grow">${pic(x)}<span class="copy"><span class="time">${esc(x.time || x.kind)}</span><b>${esc(x.title)}</b><small>${esc(x.parking?tr("Parking przy szlaku","Trail parking","חניה ליד המסלול"):x.sub)}</small></span></button>${preview ? "" : btn("item:" + j, "ellipsis", "", "more", tr("Opcje","Options","אפשרויות")+" · "+x.title)}</div>`;
    const moveLabel=tr('Przeciągnij lub użyj strzałek ↑ ↓','Drag or use arrow keys ↑ ↓','גררו או השתמשו בחצים ↑ ↓');
    const renderGroup=(group,offset)=>group.map((x, n) => {const j=offset+n;return `<div class="stop ${x.service?'paid':''}" data-index="${j}">${preview?'<span class="idx">'+(n+1)+'</span>':'<button type="button" class="handle" aria-label="'+esc(moveLabel+' · '+x.title)+'" title="'+moveLabel+'" aria-keyshortcuts="ArrowUp ArrowDown"><span class="idx">'+(n+1)+'</span><span class="grip" aria-hidden="true"></span></button>'}${card(x, j)}</div>`}).join("");
    $("#timeline").innerHTML =
      `<div class="between"><div><h2>${name}</h2><div class="subtitle">${tr("Punkty", "Stops", "תחנות")} · ${places.length}</div></div>${preview ? "" : btn("dayedit", "pencil", "", "square", tr("Miasto i notatki","City and notes","עיר והערות"))}</div>${D.notes ? btn("dayedit", "", esc(D.notes), "note wide") : ""}<div class="stops routeStops">${renderGroup(places,0)}</div>${preview ? "" : btn("add", "plus", add, "btn add")}${services.length?`<section class="serviceGroup"><div class="between"><h3>${tr("Usługi tego dnia","Services for this day","שירותי היום")}</h3><span>${services.length}</span></div><div class="stops serviceStops">${renderGroup(services,places.length)}</div></section>`:""}${preview?"":D.other.filter(x=>x.icon==="sticky-note"||x.ride).map((x) => '<div class="between noteRow">'+btn("readNote:"+D.other.indexOf(x),x.icon,esc(x.title),"btn wide soft")+btn("note:"+D.other.indexOf(x),"ellipsis","","more",tr("Opcje","Options","אפשרויות"))+'</div>').join("")}`;
    const timeline=$('#timeline');
    const cancel=tr('Anuluj','Cancel','ביטול'),remove=tr('Usuń','Remove','הסרה'),close=tr('Zamknij','Close','סגירה');
    const cross=key=>btn(key,'x','','square',close);
    const clearEditor=()=>timeline.querySelector('.inlineEdit')?.remove();
    function editor(after,html,kind,id){
      const nested=after.classList.contains('entryDetails');
      if(!nested)clearEditor();
      const f=document.createElement(kind==='details'?'section':'form');
      if(kind==='details')kind=null;
      f.className='inlineEdit';
      f.innerHTML=html+(kind?'<div class="editBtns">'+btn('closeInline','',cancel,'btn soft')+'<button class="btn primary" type="submit">'+tr('Zapisz','Save','שמירה')+'</button></div>':'')+'<small role="alert"></small>';
      if(nested){
        f.classList.add('editFields');
        f.querySelector(':scope > b')?.remove();
        after.querySelector('.editToggle').hidden=true;
        after.querySelector('.detailHead').after(f);
      }else after.after(f);
      f.querySelectorAll('button:not([type])').forEach(b=>b.type='button');
      f.onsubmit=async e=>{
        e.preventDefault();
        if(!kind)return;
        const vals=Object.fromEntries(new FormData(f)),msg=f.querySelector('[role=alert]');
        if(vals.end&&(!vals.start||vals.end<=vals.start)){
          msg.textContent=tr('Wybierz początek i późniejszą godzinę zakończenia.','Enter a start time and a later end time.','בחרו שעות תקינות');return;
        }
        f.inert=true;
        try{if(await model.editEntry(D.id,id,kind,vals))return}catch(err){console.error(err)}
        f.inert=false;
        msg.textContent=tr('Nie udało się zapisać zmian.','Could not save changes.','השמירה נכשלה');
      };
      f.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closePanel(f)}};
      f.scrollIntoView({block:'start'});
      return f;
    }
    function closePanel(f){
      if(f?.classList.contains('editFields')){
        const edit=f.parentElement.querySelector('.editToggle');
        f.remove();edit.hidden=false;edit.focus();
      }else clearEditor();
    }
    function options(v,note=false,view=false){
      const x=note?D.other[v]:rows[v],details=note?{}:model.entryDetails(D.id,x.id);
      if(!details)return;
        const target=note?timeline.querySelector('[data-a="note:'+v+'"]').parentElement:timeline.querySelector('[data-index="'+v+'"]');
        if(view){
        const html='<div class="between detailHead"><b>'+esc(x.title)+'</b>'+btn('editHere','pencil',tr('Edytuj','Edit','עריכה'),'btn soft editToggle')+cross('closeInline')+'</div>'+
          '<small>'+esc([D.date,x.time,x.sub].filter(Boolean).join(' · '))+'</small>'+
          (details.fields||[]).map(([k,val])=>'<div class="ce-detail-row"><b>'+esc(k)+'</b><span>'+esc(val)+'</span></div>').join('')+
          (details.html||'')+(details.url?'<a target="_blank" rel="noopener" href="'+esc(details.url)+'">'+tr('Otwórz','Open','פתיחה')+' ↗</a>':'');
        const f=editor(target,html,'details',x.id);
        f.classList.add('entryDetails');
        f.querySelector('.editToggle').onclick=()=>model.startEdit(D.id,x.id,f,editor,newDay=>{active=newDay;selected=0;all=false});
        const promo=f.querySelector('[data-rec-promo-btn]');
        if(promo)promo.onclick=()=>details.promo(()=>{f.querySelector('[data-rec-promo-code]').textContent=promo.dataset.recPromoBtn;promo.hidden=true});
        f.querySelector('.square').focus({preventScroll:true});
return;
        }
      const dlg=document.createElement('dialog');
      dlg.className='entryMenu';
      dlg.setAttribute('aria-label',x.title);
      const message=details.range?tr('Usunąć usługę ze wszystkich dni tego zakresu?','Remove this service from every day in its date range?','להסיר מכל הימים?'):tr('Usunąć z tego dnia?','Remove from this day?','להסיר מהיום?');
      dlg.innerHTML='<div class="between"><strong>'+esc(x.title)+'</strong>'+cross('dismiss')+'</div><div class="menuBtns"><p>'+message+'</p>'+btn('dismiss','',cancel,'btn soft')+btn('confirm','',remove,'btn danger')+'</div><small role="alert"></small>';
      timeline.append(dlg);
      dlg.onclose=()=>dlg.remove();
      dlg.onclick=async e=>{
        e.stopPropagation();
        const act=e.target.closest('button')?.dataset.a;
        if(act==='dismiss'||(e.target===dlg&& !dlg.matches(":hover")))return dlg.close();
        if(act==='confirm'){
          dlg.inert=true;
          try{if(await model.editEntry(D.id,x.id,'remove',{})){dlg.close();return}}catch(err){console.error(err)}
          dlg.inert=false;
          dlg.querySelector('[role=alert]').textContent=tr('Nie udało się usunąć.','Could not remove.','ההסרה נכשלה');return;
        }

      };
      dlg.showModal();
    }
    if(!preview&&rows.length>1&&model.reorder){
      for(const list of timeline.querySelectorAll('.stops')){
      const nodes=Array.from(list.children);
      const offset=list.classList.contains('serviceStops')?places.length:0;
      const group=list.classList.contains('serviceStops')?services:places;
      const save=async(from,to)=>{
        if(from===to||list.inert)return;
        const order=group.map(x=>x.id);
        order.splice(to,0,order.splice(from,1)[0]);
        // Keep the other group's database slots intact, including interleaved legacy days.
        let k=0;
        const ids=D.items.map(x=>!!x.service===!!group[from].service?order[k++]:x.id);
        list.inert=true;
        list.setAttribute('aria-busy','true');
        selected=offset+to;
        const ok=await model.reorder(D.id,ids,group[from].id);
        list.inert=false;
        list.removeAttribute('aria-busy');
        if(active===D.id){
          const handle=root.querySelectorAll('.handle')[offset+(ok?to:from)];
          handle?.focus({preventScroll:true});
          handle?.scrollIntoView({block:'nearest'});
        }
      };
      let held=false;
      nodes.forEach((row,from)=>{
        const h=row.querySelector('.handle');
        h.onkeydown=e=>{
          if(held||!['ArrowUp','ArrowDown'].includes(e.key))return;
          e.preventDefault();
          save(from,Math.max(0,Math.min(nodes.length-1,from+(e.key==='ArrowDown'?1:-1))));
        };
        h.onpointerdown=e=>{
          if(held||!e.isPrimary||e.button!==0)return;
          held=true;
          h.setPointerCapture(e.pointerId);
          const origin=e.clientY,offset=origin-row.getBoundingClientRect().top;
          let y=origin,frame,started=false,to=from;
          function paint(){
            if(!row.isConnected)return;
            const r=row.getBoundingClientRect();
            const top=y-offset;
            const center=top+r.height/2;
            row.style.top=(top-r.top+(parseFloat(row.style.top)||0))+'px';
            to=from;
            nodes.forEach((other,k)=>{
              other.classList.remove('before','after');
              if(k===from)return;
              const b=other.getBoundingClientRect();
              if(k<from&&center<b.top+b.height/2)to=Math.min(k,to);
              if(k>from&&center>b.top+b.height/2)to=k;
            });
            if(to!==from)nodes[to].classList.add(to<from?'before':'after');
            const edge=Math.min(110,innerHeight*.19);
            const speed=y<edge&&y<origin-8&&from>0?-Math.ceil((edge-y)/10):
              y>innerHeight-edge&&y>origin+8&&from<nodes.length-1?Math.ceil((y-innerHeight+edge)/10):0;
            if(speed)window.scrollBy({top:speed,behavior:'instant'});
            frame=requestAnimationFrame(paint);
          }
          h.onpointermove=ev=>{
            if(ev.pointerId!==e.pointerId)return;
            y=ev.clientY;
            if(!started&&Math.abs(y-origin)>4){
              started=true;
              row.classList.add('dragging');
              paint();
            }
          };
          const finish=ev=>{
            if(ev.pointerId!==e.pointerId)return;
            held=false;
            h.onpointermove=h.onpointerup=h.onpointercancel=h.onlostpointercapture=null;
            if(started&&ev.type==='pointerup'){
              cancelAnimationFrame(frame);
              y=ev.clientY;
              paint();
            }
            cancelAnimationFrame(frame);
            nodes.forEach(n=>n.classList.remove('before','after','dragging'));
            row.style.top='';
            if(started&&ev.type==='pointerup')save(from,to);
          };
          h.onpointerup=h.onpointercancel=h.onlostpointercapture=finish;
        };
      });
      }
    }
    $("#summary").style.display = preview ? "none" : "";
    $("#summary").innerHTML = preview
      ? ""
      : `<div class="money">${i("wallet")}</div><div class="grow"><h3>${tr("Rezerwacje podróży", "Trip bookings", "הזמנות")}</h3>${btn("cost","",tr("Zobacz usługi","View services","הצגת שירותים"),"link")}</div><b class="price">${esc(total)}</b>${btn("cost", "shopping-bag", tr("Rezerwuj razem", "Book together", "הזמנה משותפת"), "btn primary")}`;
    const blocks=[
      ['trips',tr('Wycieczki','Trips','טיולים')],
      ['recommendations',tr('Polecane miejsca','Recommended places','מקומות מומלצים')],
      ['pois',tr('Miejsca do odwiedzenia','Places to see','אתרים לביקור')]
    ];
    const grid=$('#ideas');
    const oldScroll=[...grid.querySelectorAll('.ideas')].map(e=>e.scrollLeft);
    grid.innerHTML=preview?'':blocks.map(([tab,title],k)=>{
      const rows=ideas.filter(x=>x.tab===tab);
      if(!rows.length)return '';
      const filters=k===2?'<select aria-label="'+tr('Miasto','City','עיר')+'"><option value="">'+tr('Wszystkie miasta','All cities','כל הערים')+'</option>'+[...new Set(rows.flatMap(r=>r.tags))].sort().map(v=>'<option value="'+esc(v)+'">'+esc(v==='-'?tr('Bez miasta','Unassigned','ללא עיר'):v)+'</option>').join('')+'</select>':'<div>'+btn('backrow:'+k,'chevron-left','','round',tr('Wstecz','Previous','הקודם'))+btn('nextrow:'+k,'chevron-right','','round',tr('Dalej','Next','הבא'))+'</div>';
      return `<section class="inspire"><div class="between"><h2>${title} <small>${rows.length}</small></h2>${filters}</div>
      <div class="${k===2?'allPlaces':'scroll ideas'}">${rows.map(x=>`<div class="idea" data-tags="${esc((x.tags||[]).join('|'))}"><button type="button" data-a="idea:${x.index}">${x.image?`<img loading="lazy" decoding="async" src="${esc(x.image)}" alt="">`:''}<span class="noPhoto" aria-hidden="true">${esc(x.icon||'📍')}</span><span class="round">${i('plus')}</span><b>${esc(x.title)}</b></button></div>`).join('')}</div></section>`;
    }).join('');
    grid.querySelectorAll('img').forEach(im=>im.onerror=()=>im.remove());
    grid.querySelectorAll('.ideas').forEach((el,k)=>el.scrollLeft=oldScroll[k]||0);
    const filter=grid.querySelector('select');
    if(filter){
      filter.value=Array.from(filter.options).some(o=>o.value===cityFilter)?cityFilter:'';
      filter.onchange=()=>{
        cityFilter=filter.value;
        const cards=grid.querySelectorAll('.allPlaces .idea');
        let count=0;
        cards.forEach(el=>{el.hidden=!!cityFilter&&!el.dataset.tags.split('|').includes(cityFilter);if(!el.hidden)count++});
        filter.closest('section').querySelector('small').textContent=count;
      };
      filter.onchange();
    }
    const groups = (all ? days : [D]).map((y) => y.items.filter(x=>!x.service)),
      points = groups.flat().filter((x) => x.ll);
    const info = $("#info"),
      err = tr(
        "Nie udało się wyznaczyć pełnej trasy.",
        "Full route unavailable.",
        "המסלול אינו זמין",
      );
    info.textContent = "";
    onClick = (e) => {
      let b = e.target.closest("[data-a]");
      if (!b) return;
      let [key, v] = b.dataset.a.split(":");
      v = Number(v);
      if(b.closest('.entryMenu')||key==='editHere')return;
      if(key==='closeInline')return closePanel(b.closest('.inlineEdit'));
      if(key==='dayedit')return editor(timeline.firstElementChild,'<label>'+tr('Miasto','City','עיר')+'<input name="city" value="'+esc(D.city||'')+'"></label><label>'+tr('Notatki','Notes','הערות')+'<textarea name="notes" rows="3">'+esc(D.notes||'')+'</textarea></label>','day');
      if(!preview&&key==='readNote')return options(v,true,true);
      if(!preview&&(key==='item'||key==='note'))return options(v,key==='note');
      if(key==='backrow'||key==='nextrow'){
        const row=b.closest('section').querySelector('.ideas');
        row.scrollBy({left:(key==='nextrow'?1:-1)*(getComputedStyle(row).direction==='rtl'?-1:1)*row.clientWidth*.85,behavior:'smooth'});return;
      }
      if (key === "day" || key === "prev" || key === "next") {
        let n =
          key === "day"
            ? v
            : Math.min(
                days.length - 1,
                Math.max(0, d + (key === "next" ? 1 : -1)),
              );
        active = days[n].id;
        selected = 0;
        all = false;
        action("select", n);
        return;
      }
      if (key === "focus") {
        if(!preview&&timeline.querySelector('[data-index="'+v+'"]')?.nextElementSibling?.classList.contains('inlineEdit'))return clearEditor();
        selected = v;
        all = false;
        update(model);
        if (rows[v].ll && map) map.panTo(rows[v].ll, { animate: false });
        if(!preview)return options(v,false,true);
        return;
      }
      if (key === "whole" || key === "single") {
        all = key === "whole";
        update(model);
        return;
      }
      if (key === "plus") return map.zoomIn();
      if (key === "minus") return map.zoomOut();
      if (key === "fit") return fit();
      if (key === "full") {
        if (!preview && !all && points.length) return action("overlay", d);
        $("#geo").classList.toggle("full");
        update(model);
        return;
      }
      if (!preview) action(key, d, v);
    };
    if (!window.L) {
      info.textContent = err;
      return;
    }
    if (!map) {
      map = L.map($("#map"), {
        zoomControl: false,
        scrollWheelZoom: false,
        zoomSnap: 0.25,
        minZoom: 6,
        maxZoom: 18,
        dragging: !L.Browser.mobile,
        attributionControl: false,
      }).setView([35, 33.4], 8);
      L.control
        .attribution({ prefix: false })
        .addAttribution(
          '<a href="https://osm.org/copyright" target="_blank">© OpenStreetMap</a> · <a href="/assets/planner/source.txt" target="_blank">Geofabrik</a>',
        )
        .addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
      }).addTo(map);
      layer = L.layerGroup().addTo(map);
      map.on("dragstart zoomstart", () => (used = true));
    }
    const full = $("#geo").classList.contains("full");
    if (L.Browser.mobile) {
      if (full) map.dragging.enable();
      else map.dragging.disable();
    }
    $("#tools").innerHTML =
      '<div class="switch">' +
      (preview
        ? btn("fit", "car-front", tr("Trasa autem", "Drive", "נסיעה"), "active")
        : btn("single", "", day(d), all ? "" : "active") +
          btn(
            "whole",
            "",
            tr("Cały wyjazd", "Entire trip", "כל הטיול"),
            all ? "active" : "",
          )) +
      '</div><div class="zoom">' +
      btn(
        "full",
        full ? "minimize" : "maximize",
        "",
        "square",
        tr("Pełny ekran", "Fullscreen", "מסך מלא"),
      ) +
      btn("plus", "plus", "", "square zoomstep", "Zoom +") +
      btn("minus", "", "−", "square zoomstep", "Zoom −") +
      btn("fit", "locate-fixed", "", "square", tr("Dopasuj", "Fit", "מיקוד")) +
      "</div>";
    layer.clearLayers();
    extent = points.map((x) => x.ll);
    groups.forEach((group, n) =>
      group.forEach((x, j) => {
        if (!x.ll) return;
        const hot = !all && selected === j;
        L.marker(x.ll, {
          title: x.title,
          zIndexOffset: hot ? 500 : 0,
          icon: L.divIcon({
            className: "marker",
            iconSize: [37, 37],
            iconAnchor: [18, 42],
            html: `<div class="pin ${hot ? "hot" : ""}"><span>${1 + (all ? n : j)}</span></div>`,
          }),
        })
          .on("click", () => {
            selected = j;
            if (all) {
              all = false;
              active = days[n].id;
              action("select", n);
            } else update(model);
          })
          .addTo(layer);
      }),
    );
    $("#peek").innerHTML =
      rows[selected]?.ll && !all ? card(rows[selected], selected) : "";
    fit();
    used = false;
    const trailLink=()=>{
      if(!points.some(x=>x.parking))return;
      const link=document.createElement('a');
      link.textContent=tr('Avakas · Sprawdź dostępność szlaku','Avakas · Check trail status','בדיקת מצב המסלול');
      link.href='https://www.visitcyprus.com/discover-cyprus/nature/nature-trails-2/avakas-gorge-linear-pafos-paphos-district-akamas-forest-nature-trail/';link.target='_blank';link.rel='noopener';
      info.append(' · ',link)
    };
    const runs = groups.flatMap((group) => {
      let a = [[]];
      for (let x of group) {
        if(x.service)continue;
        if (x.ll) a.at(-1).push(x.ll);
        else a.push([]);
      }
      return a.filter((g) => g.length > 1);
    });
    const missing = groups.some((g) => g.some((x) => !x.ll&&!x.service));
    if (!runs.length) {
      info.textContent = missing
        ? err
        : tr(
            "Dodaj dwa miejsca, żeby zobaczyć trasę autem.",
            "Add two places to see the drive.",
            "הוסיפו שני מקומות להצגת המסלול",
          );
      trailLink();
      return;
    }
    info.textContent = tr(
      "Wyznaczam trasę autem…",
      "Calculating drive…",
      "מחשב מסלול…",
    );
    (async () => {
      let km = 0,
        sec = 0,
        gap = 0,
        failed = missing,
        count = 0;
      for (const run of runs) {
        let legs = await drive(run);
        if (turn !== epoch || !node.isConnected) return;
        extent = extent.concat(plot(map, legs, layer));
        for (const l of legs) {
          if (!l) {
            failed = true;
            continue;
          }
          count++;
          km += l.meters;
          sec += l.seconds;
          gap = Math.max(gap, l.gap);
        }
      }
      if (!used) fit();
      let min = Math.ceil(sec / 60);
      info.textContent = [
        count
          ? tr("Autem", "Driving", "נסיעה") +
            " · " +
            (km / 1000).toFixed(1) +
            " km · ~" +
            (min >= 60 ? Math.floor(min / 60) + " h " : "") +
            (min % 60) +
            " min"
          : "",
        failed ? err : "",
        gap > 90
          ? tr(
              "Od drogi do punktu w linii prostej maks.",
              "Max. straight-line gap from road",
              "מרחק מהכביש עד",
            ) +
            " " +
            Math.round(gap) +
            " m"
          : "",
      ]
        .filter(Boolean)
        .join("  ·  ");trailLink();
    })().catch(() => {
      if (turn === epoch) info.textContent = err;
    });
  };
}

const root = document.createElement("section");
root.id = "tripRoot";
shell.prepend(root);
mount = viewer(root);
const demoHost = document.createElement("div");
q(".planner-hero").append(demoHost);
function preview() {
  guest ??= viewer(demoHost);
  guest({
    preview: true,
    days: [
      {
        city: "Ayia Napa · Cape Greco",
        items: sample.map((p, n) => ({
          title: p.names[lang()] || p.n,
          time: ["09:00", "11:30", "14:00", "17:30"][n],
          ll: [p.lat, p.lng],
          image: "/assets/planner/" + p.id + ".webp",
        })),
      },
    ],
  });
}
new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) preview();
}).observe(demoHost);
new MutationObserver(() => {
  if (guest && demoHost.offsetWidth) preview();
  if (api) present(api);
}).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["lang"],
});
let saved = new URLSearchParams(location.search).get("catalog") === "saved";
export function present(data) {
  if(api?.plan?.id===data.plan?.id && shell.dataset.sheet==='catalog'){
    const known=new Set(api.days.flatMap(day=>day.items.map(x=>x.id)));
    const added=data.days.find(day=>day.items.some(x=>!known.has(x.id)));
    if(added)active=added.id;
  }
  api = data;
  let { plan, days, picks, open } = data;
  const count = days.reduce((a, y) => a + y.items.length + y.other.length, 0);

  if (
    planId !== plan?.id ||
    (count > lastCount && shell.dataset.sheet === "catalog")
  )
    hide();
  planId = plan?.id;
  lastCount = count;
  if (!days.some((y) => y.id === active)) active = days[0]?.id;
  let d = days.findIndex((y) => y.id === active),
    items = days[d]?.items || [],
    last = items.at(-1)?.ll;
  const ideas=picks.map((x,index)=>({...x,index}));
  function action(key, n, j) {
    if (key === "select") return present(data);
    if (key === "overlay") return open("overlay", days[n].id);
    if (["add", "services", "idea", "saved"].includes(key)) {
      open(key,days[n].id,key==="idea"?ideas[j]:null);
      sheet("catalog", n);
    } else sheet(key === "share" ? "edit" : key, n);
  }
  mount({ ...data, ideas, action });
  if (saved && days.length && data.loaded) {
    saved = false;
    action("saved", d);
  }
}

// Keep the shared account, language, SOS, saved and menu controllers.
const header = q("[data-site-navigation]"),
  brand = header?.querySelector(".brand-title");
if (header && brand) {
  brand.hidden = true;
  brand.insertAdjacentHTML(
    "afterend",
    '<strong class="tripLogo">Cyprus<span>Eye</span></strong>',
  );
  const links = document.createElement("nav");
  links.className = "tripLinks";
  header.querySelector(".nav-modern__brand-block").after(links);
  const book = () => {
    if (api?.days.length) {
      const day = api.days.find((y) => y.id === active) || api.days[0];
      api.open("services", day.id);
      sheet("catalog");
    } else if (shell.getClientRects().length) sheet("new");
    else q(".planner-hero [data-open-auth]")?.click();
  };
  const account = () => q("[data-ce-account]")?.click();
  const top = () => {
    hide();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  function labels() {
    const home = tr("Odkrywaj", "Explore", "גלו"),
      reserve = tr("Rezerwuj", "Book", "הזמנה"),
      plan = tr("Plan podróży", "Trip planner", "תכנון טיול");
    links.innerHTML = `<a href="/index.html?lang=${["pl", "en", "he"][lang()] || "en"}">${i("compass")}${home}</a>${btn("reserve", "calendar-days", reserve, "")}${btn("top", "map", plan, "tripCurrent")}`;
    links.querySelector("[data-a=reserve]").onclick = book;
    links.querySelector("[data-a=top]").onclick = top;
    const bottom = q(".ce-bottom-nav");
    if (bottom) {
      const map = bottom.querySelector("[data-ce-route=map]");
      const saved = bottom.querySelector("[data-ce-panel=saved]");
      if (map && saved) {
        bottom.insertAdjacentHTML(
          "beforeend",
          btn("reserve", "calendar-days", reserve, "tripReserve") +
            btn("top", "route", tr("Plan", "Plan", "תוכנית"), "tripCurrent"),
        );
        bottom
          .querySelectorAll(".tripReserve,.tripCurrent")
          .forEach((el, j, list) => {
            if (j < list.length - 2) el.remove();
          });
        bottom.querySelector(".tripReserve").onclick = book;
        bottom.querySelector(".tripCurrent").onclick = top;
      }
    }
  }
  labels();
  new MutationObserver(labels).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  const cart = q("#btnOpenCart");
  if (cart) {
    cart.firstChild.textContent = "";
    cart.insertAdjacentHTML("afterbegin", i("shopping-bag"));
    cart.addEventListener("click", () => (api?.plan ? sheet("cost") : book()));
  }
  header.querySelector(".ce-menu-toggle")?.setAttribute("aria-label", "Menu");
  const user = document.createElement("button");
  user.type = "button";
  user.className = "tripUser";
  user.innerHTML = i("user-round");
  user.setAttribute("aria-label", tr("Konto", "Account", "חשבון"));
  user.onclick = account;
  header.querySelector(".nav-modern__top-actions")?.append(user);
}
