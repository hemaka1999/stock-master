"use client";

import { Bill, BillItem } from "@/lib/types";

interface BillViewProps {
  bill: Bill;
  onClose: () => void;
}

export default function BillView({ bill, onClose }: BillViewProps) {
  const products = (() => {
    const prods = typeof bill.products === 'string'
      ? JSON.parse(bill.products)
      : bill.products;
    return (prods as BillItem[]).map(item => ({
      ...item,
      price: Number(item.price),
      total: Number(item.total),
      quantity: Number(item.quantity)
    }));
  })();
  const totalProductsCount = products.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl bg-white dark:bg-zinc-900 p-8 shadow-2xl border border-zinc-200 dark:border-zinc-800 my-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
              Bill #{bill.bill_number}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Created on {new Date(bill.bill_date).toLocaleDateString()}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Metadata Section */}
          <div className="lg:col-span-1 space-y-6">
            <section>
              <h3 className="text-sm font-bold uppercase text-zinc-400 mb-3 border-b dark:border-zinc-800 pb-1">Shop Details</h3>
              <p className="text-lg font-semibold text-zinc-900 dark:text-white">{bill.shop_name}</p>
            </section>

            <section>
              <h3 className="text-sm font-bold uppercase text-zinc-400 mb-3 border-b dark:border-zinc-800 pb-1">Payment Info</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Method:</span>
                  <span className="font-medium text-zinc-900 dark:text-white capitalize">{bill.payment_method}</span>
                </div>
                {bill.cheque_number && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Cheque #:</span>
                    <span className="font-medium text-zinc-900 dark:text-white">{bill.cheque_number}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-zinc-500">Status:</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-xs capitalize ${
                    bill.status === 'completed' ? 'bg-green-100 text-green-700' :
                    bill.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {bill.status}
                  </span>
                </div>
              </div>
            </section>

            {bill.note && (
              <section>
                <h3 className="text-sm font-bold uppercase text-zinc-400 mb-3 border-b dark:border-zinc-800 pb-1">Note</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-lg border border-zinc-100 dark:border-zinc-900">
                  {bill.note}
                </p>
              </section>
            )}
          </div>

          {/* Products List */}
          <div className="lg:col-span-2 space-y-4 flex flex-col">
            <h3 className="text-sm font-bold uppercase text-zinc-400 border-b dark:border-zinc-800 pb-1">Line Items</h3>
            <div className="flex-1 min-h-[300px] max-h-[400px] overflow-y-auto border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white dark:bg-zinc-900 shadow-sm border-b dark:border-zinc-800">
                  <tr className="text-xs font-bold uppercase text-zinc-500 dark:text-zinc-400">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Weight</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {products.map((item) => (
                    <tr key={item.id} className="hover:bg-white dark:hover:bg-zinc-900 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white">{item.name}</td>
                      <td className="px-4 py-3 text-sm text-zinc-500">{item.unit_weight}</td>
                      <td className="px-4 py-3 text-sm text-zinc-500 text-right">Rs.{item.price.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm font-bold text-center">{item.quantity}</td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-zinc-900 dark:text-white">
                        Rs.{item.total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary Footer */}
            <div className="mt-auto bg-zinc-900 dark:bg-black p-6 rounded-xl shadow-lg flex flex-col sm:flex-row justify-between items-center gap-4 border border-zinc-800">
              <div className="flex flex-col">
                <span className="text-xs uppercase text-zinc-500 font-bold">Total Items</span>
                <span className="text-2xl font-black text-white">{totalProductsCount} Products</span>
              </div>
              <div className="flex flex-col items-center sm:items-end">
                <span className="text-xs uppercase text-zinc-500 font-bold text-right">Grand Total</span>
                <span className="text-4xl font-black text-blue-400">Rs.{Number(bill.total_amount).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"
          >
            Close View
          </button>
        </div>
      </div>
    </div>
  );
}
