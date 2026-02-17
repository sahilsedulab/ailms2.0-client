import React from "react";

interface AskAIIconProps {
  className?: string;
}

export const AskAIIcon: React.FC<AskAIIconProps> = ({ className }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Brain style icon */}
      <path
        d="M9 3a3 3 0 00-3 3v1a2 2 0 00-2 2v3a2 2 0 002 2v1a3 3 0 003 3m6-15a3 3 0 013 3v1a2 2 0 012 2v3a2 2 0 01-2 2v1a3 3 0 01-3 3M9 10h6M9 14h6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
