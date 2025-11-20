import React from "react";
import { CheckCircle2 } from "lucide-react";

export type BenefitCardProps = {
  target: string;
  icon: React.ComponentType<{ className?: string }>;
  items: string[];
};

const BenefitCard: React.FC<BenefitCardProps> = ({
  target,
  icon: Icon,
  items,
}) => (
  <div className="flex flex-col h-full p-8 bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl hover:border-slate-700 transition-colors">
    <div className="flex items-center gap-3 mb-6">
      <div className="p-2 bg-slate-800 rounded-lg">
        <Icon className="w-6 h-6 text-cyan-400" />
      </div>
      <h3 className="text-xl font-bold text-white">{target}</h3>
    </div>
    <ul className="space-y-4 flex-1">
      {items.map((item, idx) => (
        <li key={idx} className="flex items-start gap-3 text-slate-300 text-sm">
          <CheckCircle2 className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

export default BenefitCard;
