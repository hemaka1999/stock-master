import { createClient } from "@/utils/supabase/server";
import { Bill, BillItem } from "@/lib/types";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);
  
  const status = searchParams.get("status");
  const paymentMethod = searchParams.get("payment_method");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const shopName = searchParams.get("shop_name");
  const billNumber = searchParams.get("bill_number");

  let query = supabase.from("bills").select("*");

  if (status) {
    query = query.eq("status", status);
  }

  if (paymentMethod) {
    query = query.eq("payment_method", paymentMethod);
  }

  if (shopName) {
    query = query.ilike("shop_name", `%${shopName}%`);
  }

  if (billNumber) {
    query = query.ilike("bill_number", `%${billNumber}%`);
  }

  // Date filtering
  if (startDate && endDate) {
    // Assuming startDate and endDate are compatible strings (e.g. YYYY-MM-DD or ISO)
    // Adjust to cover the full day if needed, or rely on provided ISO strings
    query = query.gte("bill_date", startDate).lte("bill_date", endDate);
  } else if (!status && !paymentMethod) {
    // Default to last 30 days
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    query = query.gte("bill_date", date.toISOString());
  }

  const { data: bills, error } = await query.order("bill_date", { ascending: false });

  if (error) {
    console.error("GET Bills Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(bills);
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const body = await req.json();
  const { 
    bill_number, 
    shop_name, 
    payment_method, 
    cheque_number, 
    note, 
    status, 
    products, 
    total_amount 
  } = body;

  try {
    // 1. Insert Bill (Transaction is difficult with HTTP client, proceeding sequentially)
    // Note: In production, consider using an RPC function for atomicity.
    const { data: bill, error: insertError } = await supabase
      .from("bills")
      .insert([
        {
          bill_number,
          shop_name,
          payment_method,
          cheque_number,
          note,
          status,
          products: products, // JSONB handles objects natively
          total_amount
        }
      ])
      .select()
      .single();

    if (insertError) {
      throw new Error(insertError.message);
    }

    // 2. Adjust Stock if status is NOT rejected
    if (status !== "rejected") {
      const billProducts: BillItem[] = products;
      for (const item of billProducts) {
        // We use rpc call 'decrement_stock' if created, or sequential fetch+update.
        // Sequential update without RPC is risky for concurrency but simplest to implement without SQL artifacts.
        // However, Supabase has no simple 'decrement' via REST without RPC.
        // Let's assume we read first then update? 
        // No, let's use the RPC function decrement_stock we will add to schema.sql, 
        // OR just do a simple update with current logic.
        // Wait, standard supabase-js update needs the new value.
        // I will do: fetch product -> update.
        
        const { data: product } = await supabase.from('products').select('stock_quantity').eq('id', item.id).single();
        if (product) {
            const newQuantity = (product.stock_quantity || 0) - item.quantity;
            await supabase.from('products').update({ stock_quantity: newQuantity }).eq('id', item.id);
        }
      }
    }

    return NextResponse.json({ id: bill.id, message: "Bill created successfully" });

  } catch (error: any) {
    console.error("POST Bill Error:", error);
    // Note: If stock update fails, bill is already created. 
    return NextResponse.json({ error: error.message || "Failed to create bill" }, { status: 500 });
  }
}
