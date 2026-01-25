"use client";

import { useState, useEffect } from "react";
import { Product } from "@/lib/types";
import Pagination from "@/components/common/Pagination";
import { generateStockReport } from "@/lib/pdf-utils";

const ITEMS_PER_PAGE = 20;

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentTime, setCurrentTime] = useState<string>("");

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data: Product[] = await res.json();
      setProducts(data);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }));
    };
    
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculations
  const totalProducts = products.length;
  const totalStockAmount = products.reduce((acc, p) => acc + (Number(p.unit_price) * p.stock_quantity), 0);

  const totalPages = Math.ceil(products.length / ITEMS_PER_PAGE);
  const paginatedProducts = products.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="sm:flex sm:items-center mb-8">
        <div className="sm:flex-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Whole Stock Listing</h1>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                A comprehensive overview of your entire inventory, including calculations for total stock value.
              </p>
            </div>
            <div className="flex items-center gap-3 px-4 py-2 bg-zinc-100 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700/50">
              <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-bold text-zinc-700 dark:text-zinc-300 tabular-nums">
                {currentTime}
              </span>
            </div>
            <button
              onClick={() => generateStockReport(products, totalStockAmount)}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition shadow-lg shadow-blue-500/20"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Listing
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-2 mb-10">
        <div className="bg-white dark:bg-zinc-900 overflow-hidden shadow rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6">
          <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">Total Unique Products</dt>
          <dd className="mt-1 text-3xl font-bold text-zinc-900 dark:text-white">{totalProducts}</dd>
        </div>
        <div className="bg-white dark:bg-zinc-900 overflow-hidden shadow rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6">
          <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">Total Stock Value</dt>
          <dd className="mt-1 text-3xl font-bold text-blue-600">Rs.{totalStockAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd>
        </div>
      </div>

      {/* Table Item List */}
      <div className="flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-950">
                  <tr>
                    <th className="py-4 pl-4 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:pl-6">Product Name</th>
                    <th className="px-3 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Unit Weight</th>
                    <th className="px-3 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Unit Price</th>
                    <th className="px-3 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Stock Quantity</th>
                    <th className="px-3 py-4 text-right text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-white pr-6">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {paginatedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                        Your inventory is currently empty.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-zinc-900 dark:text-white sm:pl-6">
                          {p.product_name}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-zinc-600 dark:text-zinc-400">{p.unit_weight}</td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-zinc-600 dark:text-zinc-400">
                          Rs.{typeof p.unit_price === 'number' ? p.unit_price.toFixed(2) : p.unit_price}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span className={`${p.stock_quantity <= 5 ? "text-red-500 font-bold" : "text-zinc-900 dark:text-zinc-200"}`}>
                            {p.stock_quantity}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-right text-sm font-bold text-zinc-900 dark:text-white pr-6">
                          Rs.{(p.unit_price * p.stock_quantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
