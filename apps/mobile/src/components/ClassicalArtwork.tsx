import React from "react";

export const ClassicalBustAvatar: React.FC<{ initials?: string; className?: string }> = ({
  className = "h-9 w-9",
}) => (
  <svg
    viewBox="0 0 64 64"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="14" fill="#EFE7DA" />
    <circle cx="32" cy="24" r="10.5" fill="#B69D82" />
    <path
      d="M17 55c1.5-10 7.5-16 15-16s13.5 6 15 16H17Z"
      fill="#8D735B"
    />
    <path
      d="M24 22c1-5 5-8 9-8 4.5 0 8 3.5 8 8-1.5-2-4-3-8-3-3.5 0-6.5 1-9 3Z"
      fill="#7A624B"
    />
    <path d="M26 31c2.5 2.5 9.5 2.5 12 0" stroke="#7A624B" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const ColonnadeIllustration: React.FC<{ className?: string }> = ({
  className = "h-44 w-full",
}) => (
  <svg viewBox="0 0 400 180" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="stoaSky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E6D2B8" />
        <stop offset="55%" stopColor="#C8A986" />
        <stop offset="100%" stopColor="#5D4634" />
      </linearGradient>
    </defs>
    <rect width="400" height="180" fill="url(#stoaSky)" />
    <rect x="0" y="136" width="400" height="44" fill="#3C2E23" />
    <rect x="0" y="18" width="400" height="14" fill="#4B392B" />
    {[42, 108, 174, 240, 306, 362].map((x, idx) => (
      <g key={x}>
        <rect x={x - 10} y="32" width="20" height="104" fill={idx > 3 ? "#8D7055" : "#D6C1A6"} opacity={idx > 3 ? 0.78 : 0.94} />
        <rect x={x - 13} y="30" width="26" height="6" rx="1.5" fill="#EDE0CE" />
        <rect x={x - 13} y="131" width="26" height="6" rx="1.5" fill="#B59B7E" />
      </g>
    ))}
    <polygon points="108,136 220,136 330,180 185,180" fill="#2A1F17" opacity="0.35" />
  </svg>
);

export const WorkCoverIllustration: React.FC<{ theme: string }> = ({ theme }) => {
  switch (theme) {
    case "marble-bust":
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#DDD2C0" />
          <circle cx="90" cy="44" r="18" fill="#8C7B68" />
          <path d="M58 106c4-20 15-31 32-31s28 11 32 31H58Z" fill="#6F5F4E" />
          <rect x="20" y="78" width="40" height="18" rx="2" fill="#B59C7E" opacity="0.55" />
          <rect x="122" y="72" width="38" height="24" rx="2" fill="#A38767" opacity="0.5" />
        </svg>
      );
    case "wax-scroll":
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#E8DCC8" />
          <rect x="28" y="34" width="124" height="44" rx="8" fill="#F8F2E7" stroke="#CDBBA2" strokeWidth="2" />
          <circle cx="72" cy="56" r="11" fill="#A04B34" />
          <circle cx="72" cy="56" r="6" fill="#C4674C" />
          <path d="M92 48h46M92 58h36" stroke="#B7A389" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "temple-columns":
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#DCE4EC" />
          <rect x="0" y="88" width="180" height="22" fill="#C4B69F" />
          {[38, 72, 108, 142].map((x) => (
            <g key={x}>
              <rect x={x - 7} y="24" width="14" height="64" fill="#EFE7D8" />
              <rect x={x - 10} y="21" width="20" height="4" fill="#DFD4C0" />
            </g>
          ))}
        </svg>
      );
    case "stoa-porch":
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#E9DEC9" />
          <polygon points="18,30 90,12 162,30" fill="#8C735B" />
          <rect x="20" y="30" width="140" height="7" fill="#6F573F" />
          <rect x="14" y="88" width="152" height="12" rx="1.5" fill="#B79E82" />
          {[32, 60, 90, 120, 148].map((x) => (
            <g key={x}>
              <rect x={x - 5} y="37" width="10" height="51" fill="#F5EDE0" />
              <rect x={x - 7} y="37" width="14" height="3.5" fill="#D5C2A8" />
              <rect x={x - 7} y="85" width="14" height="3.5" fill="#C4AE91" />
            </g>
          ))}
        </svg>
      );
    case "laurel":
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#E3E6DC" />
          <circle cx="90" cy="54" r="30" fill="none" stroke="#8C9776" strokeWidth="2.5" strokeDasharray="3 3" />
          <path d="M90 82C72 78 60 63 62 44c2-11 9-19 16-22" fill="none" stroke="#5F6F4E" strokeWidth="3" strokeLinecap="round" />
          <path d="M90 82c18-4 30-19 28-38-2-11-9-19-16-22" fill="none" stroke="#5F6F4E" strokeWidth="3" strokeLinecap="round" />
          {[
            [62, 58], [60, 44], [66, 31], [76, 23],
            [118, 58], [120, 44], [114, 31], [104, 23],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="5.5" fill={idx % 2 === 0 ? "#778862" : "#96A57E"} />
          ))}
          <circle cx="90" cy="54" r="10" fill="#EFE8DA" stroke="#B69D82" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 110" className="h-24 w-full rounded-xl" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="180" height="110" fill="#E3D7C3" />
          <rect x="64" y="20" width="52" height="4" rx="2" fill="#6F573F" />
          <rect x="64" y="86" width="52" height="4" rx="2" fill="#6F573F" />
          <path d="M72 24h36L94 55l14 31H72l14-31-14-31Z" fill="#F5EBDC" stroke="#8E5320" strokeWidth="2" />
          <path d="M80 78h20L90 64 80 78Z" fill="#C29157" />
        </svg>
      );
  }
};
