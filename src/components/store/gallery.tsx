"use client";

import { useRef, useState } from "react";
import { cx } from "@/components/ui";

/** Galeria deslizável (scroll-snap nativo: leve e com o gesto que o celular já conhece). */
export function Gallery({
  photos,
  alt,
}: {
  photos: { src: string; width: number; height: number }[];
  alt: string;
}) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (i: number) => {
    const el = track.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={onScroll}
        className="bg-linho flex aspect-[4/5] snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain rounded-[2rem]"
      >
        {photos.map((photo, i) => (
          <img
            key={photo.src}
            src={photo.src}
            alt={photos.length > 1 ? `${alt} — foto ${i + 1} de ${photos.length}` : alt}
            width={photo.width}
            height={photo.height}
            loading={i === 0 ? "eager" : "lazy"}
            className="size-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {photos.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ver foto ${i + 1}`}
              className={cx(
                "h-1.5 rounded-full transition-all duration-300",
                i === index ? "bg-creme w-5" : "bg-creme/60 w-1.5",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
