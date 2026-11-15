"use client";

import { useState, useId } from "react";
import { Product } from "@/lib/types";
import { Plus, Minus, X, AlertCircle, ArrowRight, Check } from "lucide-react";

interface StockAdjustmentModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (productId: string, newQuantity: number) => Promise<void>;
}

export default function StockAdjustmentModal({
  product,
  isOpen,
  onClose,
  onConfirm,
}: StockAdjustmentModalProps) {
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  if (!isOpen) return null;

  const currentStock = Number(product.stock_quantity) || 0;
  const isRemove = mode === "remove";
  const projectedStock = isRemove ? currentStock - (amount || 0) : currentStock + (amount || 0);
  const isAmountValid = amount > 0 && Number.isInteger(amount);
  const hasExceededStock = isRemove && amount > currentStock;
  const canSubmit = isAmountValid && !hasExceededStock && !isLoading;

  const quickAmounts = [1, 5, 10, 25, 50];

  const handleModeChange = (newMode: "add" | "remove") => {
    setMode(newMode);
    setError(null);
  };

  const handleAmountChange = (val: number) => {
    const cleanVal = Math.max(1, Math.floor(val));
    setAmount(cleanVal);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsLoading(true);
    setError(null);
    try {
      await onConfirm(product.id, projectedStock);
      onClose();
    } catch (err: unknown) {
      console.error(err);
      setError("Failed to update stock. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-7 animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-modal-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Stock Quick Adjust
            </span>
            <h2 id="stock-modal-title" className="text-xl font-bold text-zinc-900 dark:text-white mt-0.5">
              {product.product_name}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Unit weight: {product.unit_weight || "N/A"} • Price: Rs.{Number(product.unit_price).toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Stock Banner */}
        <div className="mt-5 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Current Stock</span>
          <span className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
            {currentStock} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">units</span>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Action Tabs: Add vs Remove */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Select Action
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl">
              <button
                type="button"
                onClick={() => handleModeChange("add")}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-all ${
                  mode === "add"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <Plus className="w-4 h-4" />
                Add Stock
              </button>
              <button
                type="button"
                onClick={() => handleModeChange("remove")}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-all ${
                  mode === "remove"
                    ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <Minus className="w-4 h-4" />
                Remove Stock
              </button>
            </div>
          </div>

          {/* Quantity Input with Stepper */}
          <div>
            <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Quantity to {mode === "add" ? "Add" : "Remove"}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAmountChange(amount - 1)}
                disabled={amount <= 1}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Decrease quantity by 1"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id={inputId}
                type="number"
                min="1"
                step="1"
                value={amount || ""}
                onChange={(e) => handleAmountChange(parseInt(e.target.value) || 0)}
                className="w-full text-center py-2.5 px-4 text-xl font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                required
              />
              <button
                type="button"
                onClick={() => handleAmountChange(amount + 1)}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                aria-label="Increase quantity by 1"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Quick chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="text-xs text-zinc-400 dark:text-zinc-500 mr-1">Presets:</span>
              {quickAmounts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAmountChange(q)}
                  className={`text-xs px-2.5 py-1 rounded-md border font-medium transition-colors ${
                    amount === q
                      ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  +{q}
                </button>
              ))}
              {isRemove && currentStock > 0 && (
                <button
                  type="button"
                  onClick={() => handleAmountChange(currentStock)}
                  className="text-xs px-2.5 py-1 rounded-md border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-100 transition-colors"
                >
                  All ({currentStock})
                </button>
              )}
            </div>
          </div>

          {/* Validation Warning */}
          {hasExceededStock && (
            <div className="flex items-center gap-2 p-3 text-sm text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Cannot remove more than the current available stock ({currentStock} units).</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 text-sm text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Preview Box */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-between">
            <div className="text-center sm:text-left">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Current Stock</p>
              <p className="text-base font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                {currentStock}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-zinc-400">
              <ArrowRight className="w-4 h-4" />
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isRemove
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                }`}
              >
                {isRemove ? `-${amount || 0}` : `+${amount || 0}`}
              </span>
            </div>

            <div className="text-center sm:text-right">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">New Projected Stock</p>
              <p
                className={`text-lg font-bold tabular-nums ${
                  hasExceededStock
                    ? "text-rose-600 dark:text-rose-400"
                    : projectedStock > 10
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {hasExceededStock ? "Invalid" : `${projectedStock} units`}
              </p>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                mode === "add"
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30"
                  : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/30"
              }`}
            >
              {isLoading ? (
                <span>Updating...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>
                    Confirm {mode === "add" ? "Addition" : "Deduction"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

