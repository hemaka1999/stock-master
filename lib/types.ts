// Removed mysql2 dependency
export interface Product {
    id: string;
    product_name: string;
    unit_weight: string;
    unit_price: number;
    stock_quantity: number;
    created_at?: string;
}

export type BillStatus = "completed" | "pending" | "rejected";
export type PaymentMethod = "cheque" | "cash" | "loan";

export interface BillItem {
    id: string;
    name: string;
    unit_weight: string;
    quantity: number;
    price: number;
    total: number;
}

export interface Bill {
  id: string;
  bill_number: string;
  shop_name: string;
  bill_date: string;
  payment_method: PaymentMethod;
  cheque_number: string | null;
  note: string | null;
  status: BillStatus;
  products: BillItem[] | string; // Supabase returns object/array (JSONB), forcing type flexibility here
  total_amount: number;
}
