import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

const rawCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const CURRENCY_SYMBOL = "RS."

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | string) {
  const numericValue = typeof value === "string" ? Number(value) : value
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0
  return rawCurrencyFormatter.format(safeValue).replace(/₹/g, CURRENCY_SYMBOL)
}
