import { type FC } from "react";
import { AlertTriangle, Check, X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface BeforeAfterProps {
  beforeSrc: string;
  afterSrc: string;
  onAccept: () => void;
  onDiscard: () => void;
  onRetry: () => void;
  loading?: boolean;
  canAccept?: boolean;
  notice?: string;
}

export const BeforeAfter: FC<BeforeAfterProps> = ({
  beforeSrc,
  afterSrc,
  onAccept,
  onDiscard,
  onRetry,
  loading = false,
  canAccept = true,
  notice,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <figure className="space-y-1.5">
          <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50 aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforeSrc}
              alt="Before AI edit"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <figcaption className="text-xs font-medium text-gray-500 text-center">
            Before
          </figcaption>
        </figure>
        <figure className="space-y-1.5">
          <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50 aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={afterSrc}
              alt="After AI edit"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <figcaption className="text-xs font-medium text-teal text-center">
            After
          </figcaption>
        </figure>
      </div>

      {notice && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-xs text-navy">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
          <span>{notice}</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canAccept && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onAccept}
            disabled={loading}
          >
            <Check className="w-4 h-4" />
            Accept result
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDiscard}
          disabled={loading}
        >
          <X className="w-4 h-4" />
          Discard
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRetry}
          disabled={loading}
          className="border-transparent text-gray-500 hover:bg-gray-50"
        >
          <RotateCcw className="w-4 h-4" />
          Retry
        </Button>
      </div>
    </div>
  );
};
