// filepath: src/components/diff/StatusBadge.tsx
import { FC } from "react";
import { DocChangeStatus } from "./types";

interface StatusBadgeProps {
  status: DocChangeStatus;
}

const STATUS_CONFIG: Record<
  DocChangeStatus,
  { bgColor: string; textColor: string; label: string }
> = {
  pending: {
    bgColor: "bg-slate-600",
    textColor: "text-slate-100",
    label: "Pending",
  },
  edited: {
    bgColor: "bg-yellow-600",
    textColor: "text-yellow-100",
    label: "Edited",
  },
  reviewed: {
    bgColor: "bg-blue-600",
    textColor: "text-blue-100",
    label: "Reviewed",
  },
  ready: {
    bgColor: "bg-green-600",
    textColor: "text-green-100",
    label: "Ready",
  },
  applied: {
    bgColor: "bg-purple-600",
    textColor: "text-purple-100",
    label: "Applied",
  },
};

const StatusBadge: FC<StatusBadgeProps> = ({ status }) => {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${config.bgColor} ${config.textColor}`}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
