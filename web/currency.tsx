import { createContext, useContext, useState, type ReactNode } from "react";
import { hardware } from "./economics";
import { useLang } from "../pwa/language";

// Only round the number shown in an input. Changing currency never rewrites the underlying values.
export const converted = (value: number, scale: number) =>
  scale === 1 ? value : Number((value / scale).toFixed(6));
export function useInputs<T extends Record<string, number>>(base: T) {
  const [values, set] = useState(base);
  function field(
    key: keyof T,
    title: string,
    unit: string,
    max = 1000000,
    min = 0,
    scale = 1,
    step: number | "any" = "any",
  ) {
    const value = values[key];
    const ready = Number.isFinite(scale) && scale > 0;
    return (
      <label>
        {title}
        <span>
          <input
            aria-label={title}
            type="number"
            step={step}
            inputMode={step === 1 ? "numeric" : undefined}
            required
            disabled={!ready}
            min={ready ? min / scale : undefined}
            max={ready ? max / scale : undefined}
            value={
              ready && Number.isFinite(value) ? converted(value, scale) : ""
            }
            onChange={(e) =>
              set({
                ...values,
                [key]: e.target.validity.valid
                  ? Number((e.target.valueAsNumber * scale).toPrecision(14))
                  : NaN,
              })
            }
          />
          {unit}
        </span>
      </label>
    );
  }
  return {
    field,
    values,
    valid: Object.values(values).every(Number.isFinite),
    reset: () => set(base),
  };
}

type Currency = "CZK" | "EUR" | "USD";
function usePrices() {
  const { en } = useLang();
  const [code, setCode] = useState<Currency>(() => {
    const c = localStorage.getItem("air.currency");
    return c === "USD" || c === "EUR" ? c : "CZK";
  });
  const rate =
    code === "CZK" ? 1 : code === "EUR" ? hardware.eur : hardware.usd;
  const currency = code === "CZK" && !en ? "Kč" : code;
  const fmt = new Intl.NumberFormat(en ? "en-GB" : "cs-CZ", {
    style: "currency",
    currency: code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  const money = (czk: number) =>
    Number.isFinite(rate) && Number.isFinite(czk)
      ? fmt.format(czk / rate)
      : "—";
  const estimate = (czk: number) =>
    money(
      code === "CZK"
        ? Math.sign(czk) * Math.round(Math.abs(czk) / 10) * 10
        : czk,
    );
  function select(code: Currency) {
    setCode(code);
    localStorage.setItem("air.currency", code);
  }
  return { code, select, currency, money, estimate, rate };
}
const Prices = createContext<ReturnType<typeof usePrices> | null>(null);
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const value = usePrices();
  return <Prices.Provider value={value}>{children}</Prices.Provider>;
}
export function useCurrency() {
  const context = useContext(Prices);
  if (!context) throw new Error("Missing CurrencyProvider");
  return context;
}
export function CurrencySelect() {
  const { code, select } = useCurrency();
  const { en } = useLang();
  return (
    <select
      className="currency"
      aria-label={en ? "Currency" : "Měna"}
      value={code}
      onChange={(e) => select(e.target.value as Currency)}
    >
      <option value="CZK">{en ? "CZK" : "Kč"}</option>
      <option>EUR</option>
      <option>USD</option>
    </select>
  );
}
