import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { Product } from "../../types/product";
import { Button } from "../ui/Button";

const starPositions = [1, 2, 3, 4, 5];
const formatRating = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function Star({ fill, size }: { fill: number; size: string }) {
  const icon = (
    <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
      <path d="M12 1.8l3.13 6.34 7 .99-5.07 4.94 1.2 6.97L12 17.75l-6.26 3.29 1.2-6.97L1.87 9.13l7-.99z" />
    </svg>
  );

  return (
    <span aria-hidden="true" className={`pointer-events-none relative block shrink-0 ${size}`}>
      <span className="block text-gray-300 dark:text-slate-600">{icon}</span>
      {fill > 0 && (
        <span
          className="absolute inset-0 text-amber-500 dark:text-amber-400"
          style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
        >
          {icon}
        </span>
      )}
    </span>
  );
}

export function ProductRating({ product, showCount = false }: { product: Product; showCount?: boolean }) {
  const { rating, ratingCount } = product;
  const label = rating > 0 ? formatRating.format(rating) : null;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-gray-600 dark:text-slate-300">
      <span className="flex" aria-hidden="true">
        {starPositions.map((position) => (
          <Star key={position} fill={Math.max(0, Math.min(1, rating - position + 1))} size="size-4" />
        ))}
      </span>
      {label ? (
        <span>
          {label}<span className={showCount ? undefined : "sr-only"}> out of 5</span>
          {showCount && ` (${ratingCount} ${ratingCount === 1 ? "rating" : "ratings"})`}
        </span>
      ) : <span>{showCount ? "No ratings yet" : "Unrated"}</span>}
    </div>
  );
}

export function RatingForm({ rating, onRate }: { rating: number | null; onRate: (rating: number) => Promise<void> }) {
  const inputName = useId();
  const [choice, setChoice] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const selected = choice ?? rating;
  const displayed = preview ?? selected ?? 0;
  const save = useMutation({
    mutationFn: onRate,
    onSuccess: () => setChoice(null),
  });

  return (
    <form className="text-center" onSubmit={(event) => {
      event.preventDefault();
      if (selected !== null && selected !== rating) save.mutate(selected);
    }}>
      <fieldset disabled={save.isPending} aria-describedby={`${inputName}-hint`}>
        <legend className="font-semibold text-gray-900 dark:text-slate-100">Rate this product</legend>
        <p id={`${inputName}-hint`} className="mt-1 text-sm text-gray-600 dark:text-slate-300">
          Choose 1 to 5 stars. Tap the left half of a star for a half step.
        </p>
        <div className="mt-2 mx-auto flex w-fit max-w-full" onPointerLeave={() => setPreview(null)}>
          {starPositions.map((position) => (
            <div key={position} className="relative grid aspect-square w-12 min-w-0 shrink place-items-center">
              <Star fill={Math.max(0, Math.min(1, displayed - position + 1))} size="size-8" />
              <div className="absolute inset-0 flex">
                {(position === 1 ? [1] : [position - 0.5, position]).map((value) => (
                  <label
                    key={value}
                    className="relative flex-1 cursor-pointer has-focus-visible:z-10 has-focus-visible:rounded has-focus-visible:outline-2 has-focus-visible:outline-primary"
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse" && !save.isPending) setPreview(value);
                    }}
                  >
                    <input
                      type="radio"
                      name={inputName}
                      value={value}
                      checked={selected === value}
                      className="sr-only"
                      onChange={() => {
                        setChoice(value);
                        save.reset();
                      }}
                    />
                    <span className="sr-only">{value} {value === 1 ? "star" : "stars"}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-1 min-h-5 text-sm text-gray-700 dark:text-slate-200">
          {displayed > 0 ? `${displayed} out of 5 selected` : "No stars selected"}
        </p>
        <Button type="submit" size="sm" className="mt-3" disabled={selected === null || selected === rating}>
          {save.isPending ? "Saving…" : rating === null ? "Submit rating" : "Update rating"}
        </Button>
      </fieldset>
      {save.isSuccess && <p role="status" className="mt-2 text-sm">Your rating was saved.</p>}
      {save.isError && <p role="alert" className="mt-2 text-sm text-primary">{save.error.message}</p>}
    </form>
  );
}
