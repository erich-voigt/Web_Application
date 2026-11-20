// Shared button styles. Each variant is a complete class string (no class
// overriding), because Tailwind resolves conflicts by stylesheet order.
const base =
  "inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60";
const medium = "px-4 py-2";
const small = "px-3 py-1.5";

const primary =
  "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 focus:ring-indigo-300";
const secondary =
  "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:ring-slate-300";
const danger =
  "bg-red-600 text-white shadow-sm hover:bg-red-700 focus:ring-red-300";
const dangerOutline =
  "border border-red-200 bg-white text-red-700 hover:bg-red-50 focus:ring-red-300";

export const primaryButton = `${base} ${medium} ${primary}`;
export const secondaryButton = `${base} ${medium} ${secondary}`;
export const dangerButton = `${base} ${medium} ${danger}`;

export const primaryButtonSmall = `${base} ${small} ${primary}`;
export const secondaryButtonSmall = `${base} ${small} ${secondary}`;
export const dangerOutlineButtonSmall = `${base} ${small} ${dangerOutline}`;
