import { type FC } from "react";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export const StatusBadge: FC<{ status: OrderStatus }> = ({ status }) => (
  <span
    className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
      ORDER_STATUS_COLORS[status],
    )}
  >
    {ORDER_STATUS_LABELS[status]}
  </span>
);
