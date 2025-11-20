import React from "react";

export type SectionBadgeProps = {
  text: string;
};

const SectionBadge: React.FC<SectionBadgeProps> = ({ text }) => (
  <span className="inline-block px-3 py-1 mb-4 text-xs font-medium tracking-wider text-cyan-400 uppercase bg-cyan-950/30 border border-cyan-900 rounded-full">
    {text}
  </span>
);

export default SectionBadge;
