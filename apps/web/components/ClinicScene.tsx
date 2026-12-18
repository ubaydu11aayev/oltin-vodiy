/** Shifokor qabuli: bemor va shifokor stol yonida. Haqiqiy xodim surati emas. */
export function ClinicScene({ label }: { label: string }) {
  return (
    <svg className="scene" viewBox="0 0 640 600" preserveAspectRatio="xMidYMax slice" role="img" aria-label={label}>
      <rect width="640" height="600" fill="#DDF2F0" />
      {/* devor: xoch belgisi va koʻrish jadvali */}
      <rect x="66" y="70" width="104" height="104" rx="16" fill="#fff" />
      <path d="M106 90h24v20h20v24h-20v20h-24v-20H86v-24h20z" fill="#0E8F86" />
      <rect x="520" y="62" width="88" height="128" rx="8" fill="#fff" />
      <g fill="#124E8C">
        <rect x="546" y="78" width="36" height="22" rx="3" />
        <rect x="537" y="112" width="22" height="13" rx="2" /><rect x="569" y="112" width="22" height="13" rx="2" />
        <rect x="534" y="138" width="14" height="9" rx="2" /><rect x="557" y="138" width="14" height="9" rx="2" /><rect x="580" y="138" width="14" height="9" rx="2" />
        <rect x="534" y="160" width="10" height="6" rx="2" /><rect x="551" y="160" width="10" height="6" rx="2" /><rect x="568" y="160" width="10" height="6" rx="2" /><rect x="585" y="160" width="10" height="6" rx="2" />
      </g>
      {/* bemor */}
      <path d="M120 292c0-62 30-96 74-96s74 34 74 96c0 40 8 62 14 88H106c6-26 14-48 14-88z" fill="#3B2A26" />
      <path d="M170 350h48v52h-48z" fill="#D79C74" />
      <ellipse cx="194" cy="294" rx="52" ry="62" fill="#E8B48C" />
      <path d="M140 296c2-50 26-74 56-74s50 24 52 72c-18-8-34-22-44-42-14 24-36 38-64 44z" fill="#3B2A26" />
      <path d="M64 560c0-112 44-168 106-176 8 18 40 18 48 0 62 8 106 64 106 176z" fill="#D4315A" />
      <g fill="#2B211E"><circle cx="178" cy="302" r="5" /><circle cx="216" cy="302" r="5" /></g>
      <path d="M180 328c8 9 24 9 32 0" fill="none" stroke="#9C4B3A" strokeWidth="5" strokeLinecap="round" />
      {/* shifokor */}
      <path d="M404 268h62v72h-62z" fill="#CF9168" />
      <g transform="translate(0 24)">
      <ellipse cx="435" cy="206" rx="64" ry="76" fill="#E3AC82" />
      <ellipse cx="371" cy="212" rx="10" ry="17" fill="#E3AC82" /><ellipse cx="499" cy="212" rx="10" ry="17" fill="#E3AC82" />
      <path d="M368 200c-8-66 26-96 70-96 46 0 74 32 64 96-8-6-12-22-14-38-36 8-76 2-98-14-10 14-16 34-22 52z" fill="#1F2733" />
      <path d="M392 186q14-9 27 0M451 186q14-9 27 0" fill="none" stroke="#1F2733" strokeWidth="6" strokeLinecap="round" />
      <g fill="#1F2733"><circle cx="407" cy="207" r="6" /><circle cx="463" cy="207" r="6" /></g>
      <path d="M436 210c-4 12-8 20 2 24" fill="none" stroke="#C2835A" strokeWidth="5" strokeLinecap="round" />
      <path d="M412 248c12 14 34 14 46 0" fill="none" stroke="#8E4636" strokeWidth="6" strokeLinecap="round" />
      </g>
      <path d="M278 600c0-164 34-246 126-272 14 26 48 26 62 0 92 26 126 108 126 272z" fill="#fff" />
      <path d="M404 328c6 40 20 72 31 92 11-20 25-52 31-92-14 26-48 26-62 0z" fill="#8FD6D1" />
      <path d="M404 328l-28 12 10 46 49 74V420c-11-20-25-52-31-92zM466 328l28 12-10 46-49 74V420c11-20 25-52 31-92z" fill="#EEF6FA" stroke="#BCD3E2" strokeWidth="3" strokeLinejoin="round" />
      <path d="M435 460v140" stroke="#BCD3E2" strokeWidth="3" />
      <path d="M392 334c-14 70-6 116 8 130M478 334c16 62 18 92 12 122" fill="none" stroke="#124E8C" strokeWidth="9" strokeLinecap="round" />
      <circle cx="489" cy="470" r="18" fill="#124E8C" /><circle cx="489" cy="470" r="8" fill="#DDF2F0" />
      <path d="M400 464c-12 6-16 18-14 28M400 464c12 4 18 14 18 26" fill="none" stroke="#124E8C" strokeWidth="7" strokeLinecap="round" />
      {/* stol va tahlil varaqasi */}
      <rect y="536" width="640" height="64" fill="#124E8C" /><rect y="536" width="640" height="12" fill="#1B64AC" />
      <path d="M286 452h118l14 92H272z" fill="#fff" stroke="#BCD3E2" strokeWidth="3" strokeLinejoin="round" />
      <path d="M292 500h22l10-22 16 40 12-26 6 8h36" fill="none" stroke="#B01E45" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M306 468h46" stroke="#6F8CA8" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
