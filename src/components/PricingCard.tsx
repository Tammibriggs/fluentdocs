import React from "react";
import { CheckCircle2, XCircle, Key } from "lucide-react";
import Button from "./Button";

export type PricingCardProps = {
  title: string;
  price: string;
  period?: string;
  description: string;
  features: { text: string; included: boolean; note?: string }[];
  ctaText: string;
  ctaVariant?: "primary" | "outline" | "glow";
  highlighted?: boolean;
  requiresKey?: boolean;
  comingSoon?: boolean;
  isActive?: boolean;
};

const PricingCard: React.FC<PricingCardProps> = ({
  title,
  price,
  period = "/month",
  description,
  features,
  ctaText,
  ctaVariant = "outline",
  highlighted = false,
  requiresKey = true,
  comingSoon = false,
  isActive = false,
}) => {
  return (
    <div
      className={`flex flex-col h-full p-8 rounded-2xl border transition-all duration-300 relative ${
        highlighted
          ? "bg-slate-900/80 border-blue-500 shadow-2xl shadow-blue-900/20 scale-105 z-10"
          : "bg-slate-950/50 border-slate-800 hover:border-slate-700"
      } `}
    >
      {isActive && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-widest rounded-full shadow-lg shadow-blue-900/50">
          Current Plan
        </div>
      )}
      {comingSoon && !isActive && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-slate-800 text-slate-300 text-[10px] font-bold uppercase tracking-widest rounded-full border border-slate-700 shadow-lg">
          Coming Soon
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-extrabold text-white">{price}</span>
          {price !== "Free" && (
            <span className="text-slate-500 font-medium">{period}</span>
          )}
        </div>
        <p className="text-slate-400 text-sm mt-4 min-h-[40px]">
          {description}
        </p>
      </div>

      {requiresKey ? (
        <div className="mb-6 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-200 text-xs flex items-center gap-2">
          <Key className="w-3 h-3" />
          <span>Requires your own LLM API Key</span>
        </div>
      ) : (
        <div className="mb-6 px-3 py-2 bg-green-500/10 border border-green-500/20 rounded-lg text-green-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-3 h-3" />
          <span>LLM API Key Included</span>
        </div>
      )}

      <div className="w-full h-px bg-slate-800 mb-6"></div>

      <ul className="space-y-4 flex-1 mb-8">
        {features.map((feature, idx) => (
          <li
            key={idx}
            className={`flex items-start gap-3 text-sm ${
              feature.included ? "text-slate-300" : "text-slate-600"
            }`}
          >
            {feature.included ? (
              <CheckCircle2 className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-slate-700 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex flex-col">
              <span>{feature.text}</span>
              {feature.note && (
                <span className="text-xs text-slate-500 mt-0.5">
                  {feature.note}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Button
        variant={isActive ? "outline" : ctaVariant}
        className="w-full justify-center"
        disabled={comingSoon || isActive}
      >
        {isActive ? "Active Plan" : comingSoon ? "Coming Soon" : ctaText}
      </Button>
    </div>
  );
};

export default PricingCard;
