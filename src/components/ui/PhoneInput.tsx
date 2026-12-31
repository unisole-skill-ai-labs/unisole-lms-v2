import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

export const COUNTRY_CODES = [
  { code: "+91", label: "India (+91)", iso: "IN" },
  { code: "+1", label: "USA / Canada (+1)", iso: "US" },
  { code: "+44", label: "UK (+44)", iso: "GB" },
  { code: "+971", label: "UAE (+971)", iso: "AE" },
  { code: "+65", label: "Singapore (+65)", iso: "SG" },
  { code: "+61", label: "Australia (+61)", iso: "AU" },
  { code: "+977", label: "Nepal (+977)", iso: "NP" },
  { code: "+94", label: "Sri Lanka (+94)", iso: "LK" },
  { code: "+880", label: "Bangladesh (+880)", iso: "BD" },
  { code: "+49", label: "Germany (+49)", iso: "DE" },
  { code: "+33", label: "France (+33)", iso: "FR" },
  { code: "+81", label: "Japan (+81)", iso: "JP" },
] as const;

interface PhoneInputProps {
  id: string;
  value: string;
  onChange: (e164: string) => void;
  required?: boolean;
  placeholder?: string;
}

function splitE164(raw: string): { dial: string | null; national: string } {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { dial: null, national: "" };
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const c of sorted) {
    if (trimmed.startsWith(c.code)) {
      return {
        dial: c.code,
        national: trimmed.slice(c.code.length).replace(/\D/g, ""),
      };
    }
  }
  return { dial: null, national: trimmed.replace(/\D/g, "") };
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  id,
  value,
  onChange,
  required = false,
  placeholder = "9876543210",
}) => {
  const parsed = useMemo(() => splitE164(value), [value]);
  const [selectedDial, setSelectedDial] = useState<string>(parsed.dial || "+91");

  useEffect(() => {
    if (parsed.dial) setSelectedDial(parsed.dial);
  }, [parsed.dial]);

  const emit = (nextDial: string, nextDigits: string) => {
    setSelectedDial(nextDial);
    const clean = nextDigits.replace(/\D/g, "").slice(0, 15);
    onChange(clean ? `${nextDial}${clean}` : "");
  };

  return (
    <div className="mt-1.5 flex rounded-lg border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 overflow-hidden">
      <div className="relative flex items-center border-r border-slate-200 bg-slate-50 shrink-0">
        <label htmlFor={`${id}-cc`} className="sr-only">
          Country code
        </label>
        <select
          id={`${id}-cc`}
          value={selectedDial}
          onChange={(e) => emit(e.target.value, parsed.national)}
          className="appearance-none bg-transparent py-2 pl-3 pr-7 text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
        >
          {COUNTRY_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.iso} {c.code}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
      </div>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        required={required}
        value={parsed.national}
        onChange={(e) => emit(selectedDial, e.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 flex-1 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono"
      />
    </div>
  );
};
