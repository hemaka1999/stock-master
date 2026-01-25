import { createClient } from "@/utils/supabase/server";
import { Bill, BillItem } from "@/lib/types";
import { NextResponse } from "next/server";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;
  
  const { data: bill, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: "Bill not found" }, { status: 404 });
  }

  return NextResponse.json(bill);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;
  
  try {
    const body = await req.json();
    const { status: newStatus, ...rest } = body;

    // 1. Get current bill for status comparison
    const { data: oldBill, error: fetchError } = await supabase
      .from("bills")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !oldBill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    const oldStatus = oldBill.status;
    // Supabase returns JSONB columns as objects, no need to parse if schema is JSONB
    const oldProducts: BillItem[] = typeof oldBill.products === 'string' ? JSON.parse(oldBill.products) : oldBill.products;
    const newProducts: BillItem[] = body.products || oldProducts;

    // 2. Adjust stock based on status and product changes
    
    // Step A: Re-add old products if the old status was NOT rejected
    // (Reverting the previous deduction)
    if (oldStatus !== "rejected") {
      for (const item of oldProducts) {
        const { data: product } = await supabase.from('products').select('stock_quantity').eq('id', item.id).single();
         if (product) {
            const newQuantity = (product.stock_quantity || 0) + item.quantity;
            await supabase.from('products').update({ stock_quantity: newQuantity }).eq('id', item.id);
        }
      }
    }

    // Step B: Deduct new products if the NEW status is NOT rejected
    if (newStatus !== "rejected") {
      for (const item of newProducts) {
         const { data: product } = await supabase.from('products').select('stock_quantity').eq('id', item.id).single();
         if (product) {
            const newQuantity = (product.stock_quantity || 0) - item.quantity;
            await supabase.from('products').update({ stock_quantity: newQuantity }).eq('id', item.id);
        }
      }
    }

    // 3. Update Bill
    const { error: updateError } = await supabase
      .from("bills")
      .update({
        status: newStatus,
        bill_number: body.bill_number,
        shop_name: body.shop_name,
        payment_method: body.payment_method,
        cheque_number: body.cheque_number,
        note: body.note,
        total_amount: body.total_amount,
        products: newProducts // Pass object directly for JSONB
      })
      .eq("id", id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return NextResponse.json({ message: "Bill updated successfully" });

  } catch (error: any) {
    console.error("PUT Bill Error:", error);
    return NextResponse.json({ error: error.message || "Failed to update bill" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;
  
  const { error } = await supabase.from("bills").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Failed to delete bill" }, { status: 500 });
  }
  
  return NextResponse.json({ message: "Bill deleted" });
}
