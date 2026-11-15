import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";
import { Product } from "@/lib/types";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const body: Omit<Product, "id" | "created_at"> = await req.json();
  const { id } = await params;

  const { error } = await supabase
    .from("products")
    .update({
      product_name: body.product_name,
      unit_weight: body.unit_weight,
      unit_price: body.unit_price,
      stock_quantity: body.stock_quantity,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "Product updated" });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const body = await req.json();
  const { id } = await params;

  const updateData: Record<string, unknown> = {};
  if (typeof body.stock_quantity === "number") {
    updateData.stock_quantity = Math.max(0, Math.floor(body.stock_quantity));
  }
  if (body.product_name !== undefined) updateData.product_name = body.product_name;
  if (body.unit_weight !== undefined) updateData.unit_weight = body.unit_weight;
  if (typeof body.unit_price === "number") updateData.unit_price = body.unit_price;

  const { error } = await supabase
    .from("products")
    .update(updateData)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "Product updated" });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "Product deleted" });
}
