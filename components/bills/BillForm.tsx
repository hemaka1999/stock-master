"use client";

import { useState, useEffect } from "react";
import { Product, Bill, BillItem, BillStatus, PaymentMethod } from "@/lib/types";

interface BillFormProps {
  initialData?: Bill | null;
  onSave: (bill: any) => void;
  onCancel: () => void;
}

export default function BillForm({ initialData, onSave, onCancel }: BillFormProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [qty, setQty] = useState<number>(0);
  
  const [formData, setFormData] = useState({
    bill_number: initialData?.bill_number || "",
    shop_name: initialData?.shop_name || "",
    payment_method: (initialData?.payment_method || "cash") as PaymentMethod,
    cheque_number: initialData?.cheque_number || "",
    note: initialData?.note || "",
    status: (initialData?.status || "pending") as BillStatus,
    products: initialData ? (() => {
      const prods = typeof initialData.products === 'string' 
        ? JSON.parse(initialData.products) 
        : initialData.products;
      return (prods as BillItem[]).map(item => ({
        ...item,
        price: Number(item.price),
        total: Number(item.total),
        quantity: Number(item.quantity)
      }));
    })() : [] as BillItem[],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/products")
      .then(res => res.json())
      .then(data => setProducts(data));
  }, []);

  const addProduct = () => {
    const prod = products.find(p => p.id === selectedProduct);
    if (!prod || qty <= 0) return;

    // Calculate available stock (total stock minus what's already in the bill)
    const inBill = formData.products.find(item => item.id === prod.id)?.quantity || 0;
    const available = prod.stock_quantity - inBill;

    if (qty > available) {
      alert(`Only ${available} available in stock.`);
      return;
    }

    // Check if already exists
    const existingIndex = formData.products.findIndex(item => item.id === prod.id);
    if (existingIndex > -1) {
      const newProducts = [...formData.products];
      newProducts[existingIndex].quantity += qty;
      newProducts[existingIndex].total = newProducts[existingIndex].quantity * newProducts[existingIndex].price;
      setFormData({ ...formData, products: newProducts });
    } else {
      const newItem: BillItem = {
        id: prod.id,
        name: prod.product_name,
        unit_weight: prod.unit_weight,
        quantity: qty,
        price: Number(prod.unit_price),
        total: Number(prod.unit_price) * qty
      };
      setFormData({ ...formData, products: [...formData.products, newItem] });
    }
    
    setSelectedProduct("");
    setSearchQuery("");
    setQty(0);
  };

  const updateQuantity = (index: number, delta: number) => {
    const newProducts = [...formData.products];
    const item = newProducts[index];
    const originalProd = products.find(p => p.id === item.id);
    if (!originalProd) return;

    const newQty = item.quantity + delta;
    if (newQty < 1) return;

    // Check against real stock
    if (newQty > originalProd.stock_quantity) {
      alert(`Cannot exceed available stock (${originalProd.stock_quantity}).`);
      return;
    }

    newProducts[index].quantity = newQty;
    newProducts[index].total = newQty * newProducts[index].price;
    setFormData({ ...formData, products: newProducts });
  };

  const removeProduct = (index: number) => {
    const newProducts = [...formData.products];
    newProducts.splice(index, 1);
    setFormData({ ...formData, products: newProducts });
  };

  // Helper to get available stock for selected product
  const getSelectedProductStock = () => {
    const prod = products.find(p => p.id === selectedProduct);
    if (!prod) return null;
    const inBill = formData.products.find(item => item.id === prod.id)?.quantity || 0;
    return {
      total: prod.stock_quantity,
      inBill,
      available: prod.stock_quantity - inBill
    };
  };

  const stockInfo = getSelectedProductStock();

  const totalAmount = formData.products.reduce((acc, item) => acc + item.total, 0);
  const totalProductsCount = formData.products.length;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.bill_number) newErrors.bill_number = "Bill number is required";
    if (!formData.shop_name) newErrors.shop_name = "Shop name is required";
    if (formData.payment_method === "cheque" && !formData.cheque_number) {
      newErrors.cheque_number = "Cheque number is required for cheque payments";
    }
    if (formData.products.length === 0) newErrors.products = "At least one product is required";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSave({ ...formData, total_amount: totalAmount });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl bg-white dark:bg-zinc-900 p-8 shadow-2xl border border-zinc-200 dark:border-zinc-800 my-8">
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-6">
          {initialData ? "Edit Bill" : "Create New Bill"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Metadata Fields */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white border-b dark:border-zinc-800 pb-2">Bill Details</h3>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Bill Number *</label>
                <input
                  className={`w-full rounded-lg border ${errors.bill_number ? 'border-red-500' : 'border-zinc-200 dark:border-zinc-800'} bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500`}
                  value={formData.bill_number}
                  onChange={e => setFormData({ ...formData, bill_number: e.target.value })}
                />
                {errors.bill_number && <p className="text-red-500 text-xs mt-1">{errors.bill_number}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Shop Name *</label>
                <input
                  className={`w-full rounded-lg border ${errors.shop_name ? 'border-red-500' : 'border-zinc-200 dark:border-zinc-800'} bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500`}
                  value={formData.shop_name}
                  onChange={e => setFormData({ ...formData, shop_name: e.target.value })}
                />
                {errors.shop_name && <p className="text-red-500 text-xs mt-1">{errors.shop_name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Payment</label>
                  <select
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                    value={formData.payment_method}
                    onChange={e => setFormData({ ...formData, payment_method: e.target.value as PaymentMethod })}
                  >
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                    <option value="loan">Loan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Status</label>
                  <select
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as BillStatus })}
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {formData.payment_method === "cheque" && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Cheque # *</label>
                  <input
                    className={`w-full rounded-lg border ${errors.cheque_number ? 'border-red-500' : 'border-zinc-200 dark:border-zinc-800'} bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500`}
                    value={formData.cheque_number}
                    onChange={e => setFormData({ ...formData, cheque_number: e.target.value })}
                  />
                  {errors.cheque_number && <p className="text-red-500 text-xs mt-1">{errors.cheque_number}</p>}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Note</label>
                <textarea
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  value={formData.note}
                  onChange={e => setFormData({ ...formData, note: e.target.value })}
                />
              </div>
            </div>

            {/* Product Selection */}
            <div className="lg:col-span-2 space-y-4 flex flex-col">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white border-b dark:border-zinc-800 pb-2">Selected Products</h3>
              
              {(!initialData || initialData.status === 'pending') ? (
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 space-y-4">
                <div className="flex flex-wrap gap-4">
                   <div className="flex-1 min-w-[200px] relative">
                    <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase mb-1">Search & Select Product</label>
                    <div className="relative">
                      <input
                        type="text"
                        className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black px-4 py-2 focus:ring-2 focus:ring-blue-500"
                        placeholder="Type product name..."
                        value={searchQuery}
                        onChange={e => {
                          setSearchQuery(e.target.value);
                          setIsDropdownOpen(true);
                        }}
                        onFocus={() => setIsDropdownOpen(true)}
                        onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}
                      />
                      {isDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                          {products
                            .filter(p => p.product_name.toLowerCase().includes(searchQuery.toLowerCase()))
                            .map(p => (
                              <button
                                key={p.id}
                                type="button"
                                className={`w-full text-left px-4 py-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors border-b last:border-0 border-zinc-100 dark:border-zinc-800 ${
                                  selectedProduct === p.id ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                                }`}
                                onClick={() => {
                                  setSelectedProduct(p.id);
                                  setSearchQuery(p.product_name);
                                  setIsDropdownOpen(false);
                                }}
                              >
                                <div className="font-bold text-sm text-zinc-900 dark:text-white">{p.product_name}</div>
                                <div className="text-xs text-zinc-500">{p.unit_weight} - Rs.{Number(p.unit_price).toFixed(2)}</div>
                              </button>
                            ))}
                          {products.filter(p => p.product_name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                            <div className="px-4 py-3 text-sm text-zinc-500 italic">No products found.</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="w-32">
                    <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase mb-1">Qty</label>
                    <input
                      type="number"
                      min="0"
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black px-4 py-2 focus:ring-2 focus:ring-blue-500 text-center"
                      value={qty}
                      onChange={e => setQty(parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={addProduct}
                      className="bg-blue-600 text-white px-8 py-2 rounded-lg hover:bg-blue-700 transition font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50"
                      disabled={!selectedProduct || (stockInfo ? qty > stockInfo.available : false)}
                    >
                      Add to Bill
                    </button>
                  </div>
                </div>

                {stockInfo && (
                  <div className="flex gap-4 p-3 bg-white/50 dark:bg-black/50 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 text-sm">
                    <div className="flex-1 flex flex-col">
                      <span className="text-zinc-500 dark:text-zinc-400 text-xs">Available Stock</span>
                      <span className="font-bold text-zinc-900 dark:text-white">{stockInfo.available} Units</span>
                    </div>
                    <div className="flex-1 flex flex-col text-right">
                      <span className="text-zinc-500 dark:text-zinc-400 text-xs">Remaining After</span>
                      <span className={`font-bold ${stockInfo.available - qty < 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {stockInfo.available - qty} Units
                      </span>
                    </div>
                  </div>
                )}
              </div>
              ) : (
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <p className="text-sm text-zinc-500 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m0-6V9m0-6H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    Bill items cannot be modified once set to {initialData.status}.
                  </p>
                </div>
              )}

              {/* Items Table-like List */}
              <div className="flex-1 min-h-[300px] max-h-[400px] overflow-y-auto border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-zinc-900 shadow-sm border-b dark:border-zinc-800">
                    <tr className="text-xs font-bold uppercase text-zinc-500 dark:text-zinc-400">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Weight</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3 text-center">Qty</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {formData.products.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-20 text-center text-zinc-400">No products added yet.</td>
                      </tr>
                    ) : (
                      formData.products.map((item, index) => (
                        <tr key={item.id} className="hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors group">
                          <td className="px-4 py-4 text-sm font-semibold text-zinc-900 dark:text-white">{item.name}</td>
                          <td className="px-4 py-4 text-sm text-zinc-500">{item.unit_weight}</td>
                          <td className="px-4 py-4 text-sm text-zinc-500">Rs.{item.price.toFixed(2)}</td>
                          <td className="px-4 py-4 text-center">
                            <span className="text-sm font-black text-zinc-900 dark:text-white">{item.quantity}</span>
                          </td>
                          <td className="px-4 py-4 text-sm text-right font-black text-blue-600 dark:text-blue-400">
                            Rs.{item.total.toFixed(2)}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {(!initialData || initialData.status === 'pending') && (
                              <button
                                type="button"
                                onClick={() => removeProduct(index)}
                                className="p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all duration-200 opacity-0 group-hover:opacity-100"
                                title="Remove Item"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              
              {errors.products && <p className="text-red-500 text-sm">{errors.products}</p>}

              {/* Product Summary Footer */}
              <div className="mt-auto bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex gap-8">
                  <div className="flex flex-col">
                    <span className="text-xs uppercase text-zinc-500 font-bold">Selected Products</span>
                    <span className="text-2xl font-black text-zinc-900 dark:text-white">{totalProductsCount} Items</span>
                  </div>
                </div>
                <div className="flex flex-col items-center sm:items-end">
                  <span className="text-xs uppercase text-zinc-500 font-bold">Total Bill Amount</span>
                  <span className="text-3xl font-black text-blue-600">Rs.{totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
            >
              {initialData ? "Update" : "Save"} Bill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
