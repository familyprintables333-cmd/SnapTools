import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="15" fill="#C6F135" />
      <path
        d="M22.5 19.5C22.5 17.2909 24.2909 15.5 26.5 15.5H37.5C39.7091 15.5 41.5 17.2909 41.5 19.5V22.5H22.5V19.5Z"
        stroke="#0B0F19"
        strokeWidth="3.25"
        strokeLinejoin="round"
      />
      <rect x="11.5" y="22.5" width="41" height="26.5" rx="4.5" fill="#0B0F19" />
      <path d="M11.5 30.75H52.5" stroke="#C6F135" strokeOpacity="0.22" strokeWidth="1.5" />
      <path
        d="M34.5 26L25.5 37.25H31.75L29.25 46L39 34.5H32.5L34.5 26Z"
        fill="#C6F135"
      />
    </svg>
  );
};
