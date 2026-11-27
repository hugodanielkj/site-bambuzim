import Link from "next/link";
import type { ComponentProps } from "react";

/** Junta classes ignorando valores falsos. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "accent" | "danger";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-oliva text-creme hover:bg-oliva-700 active:bg-oliva-700 shadow-macia",
  secondary: "bg-white/70 text-oliva ring-1 ring-areia hover:bg-white active:bg-linho",
  ghost: "text-oliva hover:bg-linho active:bg-linho",
  accent: "bg-pessego text-white hover:bg-pessego-700 active:bg-pessego-700 shadow-macia",
  danger: "text-pessego-700 ring-1 ring-pessego/30 hover:bg-pessego-50",
};

const SIZES: Record<Size, string> = {
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-14 px-6 text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", block = false) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide whitespace-nowrap",
    "transition-[background-color,transform,box-shadow] duration-150 active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-45 select-none",
    VARIANTS[variant],
    SIZES[size],
    block && "w-full",
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size; block?: boolean };

export function Button({ variant, size, block, className, ...props }: ButtonProps) {
  return <button className={cx(buttonClasses(variant, size, block), className)} {...props} />;
}

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
  block?: boolean;
};

export function LinkButton({ variant, size, block, className, ...props }: LinkButtonProps) {
  return <Link className={cx(buttonClasses(variant, size, block), className)} {...props} />;
}

/** Pílula selecionável (tamanhos, filtros). */
export function chipClasses(selected: boolean, disabled = false) {
  return cx(
    "inline-flex h-10 min-w-12 shrink-0 items-center justify-center rounded-full px-4 text-sm font-semibold",
    "transition-colors duration-150 select-none",
    selected
      ? "bg-oliva text-creme"
      : "bg-white/70 text-oliva ring-1 ring-areia hover:ring-salvia-400",
    disabled && "pointer-events-none opacity-40 line-through",
  );
}

const CARD_TONES = {
  default: "bg-white/75 ring-areia/70 shadow-macia",
  salvia: "bg-salvia-50 ring-salvia-200/70",
  pessego: "bg-pessego-50 ring-pessego/20 text-pessego-700",
} as const;

export function Card({
  tone = "default",
  className,
  ...props
}: ComponentProps<"div"> & { tone?: keyof typeof CARD_TONES }) {
  return <div className={cx("rounded-nuvem p-5 ring-1", CARD_TONES[tone], className)} {...props} />;
}

const BADGE_TONES = {
  neutral: "bg-linho text-musgo",
  salvia: "bg-salvia-100 text-oliva",
  pessego: "bg-pessego-50 text-pessego-700",
  oliva: "bg-oliva text-creme",
} as const;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: keyof typeof BADGE_TONES }) {
  return (
    <span
      className={cx(
        "inline-flex h-fit shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-wide whitespace-nowrap",
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-oliva mb-2 block text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span className="text-pessego-700 mt-1.5 block text-sm">{error}</span>
      ) : hint ? (
        <span className="text-musgo mt-1.5 block text-sm">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputClasses = cx(
  "block w-full rounded-2xl bg-white px-4 py-3.5 text-tinta ring-1 ring-areia",
  "placeholder:text-musgo/50 focus:ring-2 focus:ring-salvia-400 focus:outline-none",
  "transition-shadow",
);

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={cx(inputClasses, props.className)} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return (
    <textarea {...props} className={cx(inputClasses, "min-h-24 resize-none", props.className)} />
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="animate-surge bg-pessego-50 text-pessego-700 rounded-2xl px-4 py-3 text-sm"
    >
      {children}
    </p>
  );
}

/** Ornamento sutil: um raminho de bambu entre seções. */
export function Divider({ className }: { className?: string }) {
  return (
    <div className={cx("text-salvia-400 flex items-center gap-3", className)} aria-hidden="true">
      <span className="bg-areia h-px flex-1" />
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <path d="M12 21V4M12 9c-2-2.5-5-3-7-2.5 1 2 3.5 3.5 7 2.5zM12 13c2-2.5 5-3 7-2.5-1 2-3.5 3.5-7 2.5z" />
      </svg>
      <span className="bg-areia h-px flex-1" />
    </div>
  );
}
