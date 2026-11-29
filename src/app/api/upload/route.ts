import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { isAuthenticatedRequest } from "@/lib/auth";
import { uploadToImageKit } from "@/lib/imagekit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string | null) || "/thegamerx/uploads";

    if (!file) {
      return NextResponse.json(
        { success: false, message: "No file provided in form data" },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { success: false, message: "Uploaded file must be an image" },
        { status: 400 }
      );
    }

    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, message: "Image size exceeds 10MB limit" },
        { status: 400 }
      );
    }

    const originalExt = path.extname(file.name) || ".jpg";
    const sanitizedBase = path
      .basename(file.name, originalExt)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 40);

    const filename = `${sanitizedBase || "image"}${originalExt}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploaded = await uploadToImageKit({
      file: buffer,
      fileName: filename,
      folder,
      tags: ["thegamerx", "admin-upload"],
      useUniqueFileName: true,
    });

    return NextResponse.json({
      success: true,
      message: "Image uploaded to ImageKit.io successfully",
      url: uploaded.url,
      fileId: uploaded.fileId,
      filename: uploaded.name,
      width: uploaded.width,
      height: uploaded.height,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error uploading file";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
