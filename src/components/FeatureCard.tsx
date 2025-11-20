import React from "react";

export type FeatureCardProps = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
};

const FeatureCard: React.FC<FeatureCardProps> = ({
  icon: Icon,
  title,
  description,
}) => (
  <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-blue-500/50 transition-all duration-300 group hover:bg-slate-900">
    <div className="w-12 h-12 rounded-lg bg-blue-950/50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
      <Icon className="w-6 h-6 text-blue-400" />
    </div>
    <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-blue-200">
      {title}
    </h3>
    <p className="text-slate-400 leading-relaxed text-sm">{description}</p>
  </div>
);

export default FeatureCard;
