import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";
import { Product } from "@/lib/types";

// GET all products
export async function GET() {
  const supabase = await createClient();
  const { data: products, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(products);
}

// POST a new product
export async function POST(req: Request) {
  const supabase = await createClient();
  const body: Omit<Product, "id" | "created_at"> = await req.json();

  const { data, error } = await supabase
    .from("products")
    .insert([
      {
        product_name: body.product_name,
        unit_weight: body.unit_weight,
        unit_price: body.unit_price,
        stock_quantity: body.stock_quantity,
      },
    ])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "Product added", id: data.id });
}
