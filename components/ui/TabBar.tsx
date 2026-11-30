"use client";

/** Underlined text tabs. Also used for category filters, which behave the same way. */
export default function TabBar<T extends string>({
  label,
  tabs,
  active,
  onChange,
}: {
  label: string;
  tabs: readonly { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-6 overflow-x-auto border-b border-rule"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === active}
          onClick={() => onChange(tab.id)}
          className="-mb-px cursor-pointer whitespace-nowrap border-b-2 border-transparent py-3 text-[15px] text-fg-muted transition-colors hover:text-fg aria-selected:border-fg aria-selected:font-medium aria-selected:text-fg"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
