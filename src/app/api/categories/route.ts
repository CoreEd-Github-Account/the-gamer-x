import { NextRequest, NextResponse } from "next/server";
import { getCategories, saveCategories } from "@/lib/categories";
import { isAuthenticatedRequest } from "@/lib/auth";

export async function GET() {
  try {
    const categories = await getCategories();
    return NextResponse.json({
      success: true,
      categories,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to retrieve categories" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const categories = body.categories || body;

    if (!Array.isArray(categories)) {
      return NextResponse.json(
        { success: false, message: "Payload must include an array of categories" },
        { status: 400 }
      );
    }

    const saved = await saveCategories(categories);

    return NextResponse.json({
      success: true,
      message: "Categories updated successfully",
      categories: saved,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save categories";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
