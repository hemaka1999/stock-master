"use client";

import { useState, useEffect } from "react";
import { Bill, BillStatus } from "@/lib/types";
import BillForm from "@/components/bills/BillForm";
import BillView from "@/components/bills/BillView";
import Pagination from "@/components/common/Pagination";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { generateBillPDF } from "@/lib/pdf-utils";

const ITEMS_PER_PAGE = 20;
type TabType = "all" | "completed" | "pending" | "rejected" | "loans" | "custom";

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [viewingBill, setViewingBill] = useState<Bill | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [showOnlyDelayed, setShowOnlyDelayed] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; billId: string | null }>({ isOpen: false, billId: null });
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: new Date().toISOString().split('T')[0],
    status: "all" as BillStatus | "all",
    shop_name: "",
    bill_number: ""
  });

  const fetchBills = async () => {
    setLoading(true);
    try {
      const url = "/api/bills";
      const params = new URLSearchParams();

      if (activeTab !== "all" && activeTab !== "loans" && activeTab !== "custom") {
        params.append("status", activeTab);
      } else if (activeTab === "loans") {
        params.append("payment_method", "loan");
        params.append("status", "pending");
      } else if (activeTab === "custom") {
        if (dateRange.startDate) params.append("startDate", dateRange.startDate);
        if (dateRange.endDate) params.append("endDate", dateRange.endDate);
        if (dateRange.status !== "all") params.append("status", dateRange.status);
        if (dateRange.shop_name) params.append("shop_name", dateRange.shop_name);
        if (dateRange.bill_number) params.append("bill_number", dateRange.bill_number);
      }

      const queryString = params.toString();
      const res = await fetch(queryString ? `${url}?${queryString}` : url);
      const data = await res.json();
      setBills(data);
      setCurrentPage(1); // Reset pagination on tab change or date filter
    } catch (error) {
      console.error("Failed to fetch bills:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch automatically for predefined tabs. 
    // Custom tab requires manual trigger via Search button.
    if (activeTab !== "custom") {
      fetchBills();
    }
    setShowOnlyDelayed(false); // Reset filter on tab change
  }, [activeTab]);

  const handleSave = async (formData: any) => {
    try {
      if (editingBill) {
        await fetch(`/api/bills/${editingBill.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch("/api/bills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }
      setIsFormOpen(false);
      setEditingBill(null);
      fetchBills();
    } catch (error) {
      console.error("Failed to save bill:", error);
    }
  };

  const handleEdit = (bill: Bill) => {
    setEditingBill(bill);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirm({ isOpen: true, billId: id });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.billId) return;
    try {
      await fetch(`/api/bills/${deleteConfirm.billId}`, { method: "DELETE" });
      fetchBills();
    } catch (error) {
      console.error("Failed to delete bill:", error);
    } finally {
      setDeleteConfirm({ isOpen: false, billId: null });
    }
  };

  const tabs: { label: string; value: TabType }[] = [
    { label: "All Bills", value: "all" },
    { label: "Completed", value: "completed" },
    { label: "Pending", value: "pending" },
    { label: "Rejected", value: "rejected" },
    { label: "Loans", value: "loans" },
    { label: "Custom Range", value: "custom" },
  ];

  const filteredByDelay = activeTab === "loans" && showOnlyDelayed
    ? bills.filter(b => {
        const diff = (new Date().getTime() - new Date(b.bill_date).getTime()) / (1000 * 3600 * 24);
        return diff > 21;
      })
    : bills;

  const totalPages = Math.ceil(filteredByDelay.length / ITEMS_PER_PAGE);
  const paginatedBills = filteredByDelay.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="sm:flex sm:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Bills & Invoices</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Manage your sales records, track payments, and monitor inventory movements.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingBill(null);
            setIsFormOpen(true);
          }}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition"
        >
          Create New Bill
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-8 space-x-8 overflow-x-auto scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`pb-4 text-sm font-medium transition-colors relative ${
              activeTab === tab.value
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "custom" && (
        <div className="flex flex-wrap gap-4 mb-8 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Start Date</label>
            <input
              type="date"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
              value={dateRange.startDate}
              onChange={e => setDateRange({ ...dateRange, startDate: e.target.value })}
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">End Date</label>
            <input
              type="date"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
              value={dateRange.endDate}
              onChange={e => setDateRange({ ...dateRange, endDate: e.target.value })}
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Status</label>
            <select
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
              value={dateRange.status}
              onChange={e => setDateRange({ ...dateRange, status: e.target.value as any })}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Shop Name</label>
            <input
              type="text"
              placeholder="e.g. City Mart"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
              value={dateRange.shop_name}
              onChange={e => setDateRange({ ...dateRange, shop_name: e.target.value })}
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Bill Number</label>
            <input
              type="text"
              placeholder="e.g. BILL-001"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2 focus:ring-2 focus:ring-blue-500"
              value={dateRange.bill_number}
              onChange={e => setDateRange({ ...dateRange, bill_number: e.target.value })}
            />
          </div>
          <div className="flex-1 min-w-[200px] flex items-end">
            <button
              onClick={fetchBills}
              className="w-full bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-500/20"
            >
              Search Bills
            </button>
          </div>
        </div>
      )}

      {isFormOpen && (
        <BillForm
          initialData={editingBill}
          onSave={handleSave}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingBill(null);
          }}
        />
      )}
 
      {viewingBill && (
        <BillView
          bill={viewingBill}
          onClose={() => setViewingBill(null)}
        />
      )}

      {activeTab === "loans" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Total Outstanding Loans</p>
            <p className="text-3xl font-black text-zinc-900 dark:text-white mt-2">
              Rs.{bills.reduce((acc, b) => acc + Number(b.total_amount), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-red-100 dark:border-red-900/30 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
            <p className="text-sm font-medium text-red-500">Delayed Payments (21+ Days)</p>
            <p className="text-3xl font-black text-red-600 mt-2">
              Rs.{bills.filter(b => {
                const diff = (new Date().getTime() - new Date(b.bill_date).getTime()) / (1000 * 3600 * 24);
                return diff > 21;
              }).reduce((acc, b) => acc + Number(b.total_amount), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      )}

      {activeTab === "loans" && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 bg-zinc-50 dark:bg-zinc-900/50 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2 p-1 bg-zinc-200/50 dark:bg-zinc-800/50 rounded-xl">
            <button
              onClick={() => {
                setShowOnlyDelayed(false);
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                !showOnlyDelayed 
                  ? "bg-white dark:bg-zinc-800 text-blue-600 shadow-sm" 
                  : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              }`}
            >
              All Loans
            </button>
            <button
              onClick={() => {
                setShowOnlyDelayed(true);
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                showOnlyDelayed 
                  ? "bg-red-600 text-white shadow-lg shadow-red-500/30" 
                  : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              }`}
            >
              Delayed (21+ Days)
            </button>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Showing <span className="text-zinc-900 dark:text-white font-bold">{filteredByDelay.length}</span> {showOnlyDelayed ? 'delayed' : 'total'} records
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
              <thead className="bg-zinc-50 dark:bg-zinc-950">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Bill #</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Shop Name</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Payment</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Total</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                 {paginatedBills.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-zinc-500">No bills found for the selected period.</td>
                  </tr>
                ) : (
                  paginatedBills.map((bill) => {
                    const diffDays = Math.floor((new Date().getTime() - new Date(bill.bill_date).getTime()) / (1000 * 3600 * 24));
                    const isDelayed = activeTab === "loans" && diffDays > 21;

                    return (
                    <tr key={bill.id} className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors ${isDelayed ? 'bg-red-50/50 dark:bg-red-900/5' : ''}`}>
                      <td className="px-6 py-4 font-medium text-zinc-900 dark:text-white uppercase">
                        {bill.bill_number}
                        {isDelayed && <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white animate-pulse">OVERDUE</span>}
                      </td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">{bill.shop_name}</td>
                      <td className="px-6 py-4 text-zinc-500 text-sm">
                        <div>{new Date(bill.bill_date).toLocaleDateString()}</div>
                        {activeTab === "loans" && (
                          <div className={`text-[11px] font-bold ${isDelayed ? 'text-red-500' : 'text-zinc-400'}`}>
                            {diffDays} days ago
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="capitalize text-sm bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
                          {bill.payment_method}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          bill.status === "completed" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                          bill.status === "pending" ? (isDelayed ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400") :
                          "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        }`}>
                          {isDelayed ? "Delayed" : bill.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-zinc-900 dark:text-white">
                        Rs.{Number(bill.total_amount).toFixed(2)}
                      </td>
                       <td className="px-6 py-4 text-right space-x-4">
                        <button
                          onClick={() => generateBillPDF(bill)}
                          className="text-amber-600 hover:text-amber-800 font-medium"
                        >
                          Print
                        </button>
                        <button
                          onClick={() => setViewingBill(bill)}
                          className="text-emerald-600 hover:text-emerald-800 font-medium"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleEdit(bill)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Edit
                        </button>
                        {bill.status !== "pending" && <button
                          onClick={() => handleDelete(bill.id)}
                          className="text-red-600 hover:text-red-800 font-medium"
                        >
                          Delete
                        </button>}
                      </td>
                    </tr>
                    );
                  })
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
      )}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Bill"
        message="Are you sure you want to delete this bill? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, billId: null })}
      />
    </div>
  );
}

