import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { isAuthenticatedRequest } from "@/lib/auth";
import {
  deleteFromImageKit,
  listImageKitFiles,
  updateImageKitFile,
  uploadToImageKit,
} from "@/lib/imagekit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const folder = searchParams.get("path");
    const files = await listImageKitFiles({
      path: folder && folder !== "all" && folder !== "/thegamerx" ? folder : undefined,
      limit: 100,
    });
    return NextResponse.json({
      success: true,
      files,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list ImageKit files";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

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
    const folder = (formData.get("folder") as string | null) || "/thegamerx/media";
    const tagsRaw = (formData.get("tags") as string | null) || "";

    if (!file) {
      return NextResponse.json(
        { success: false, message: "No file provided" },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { success: false, message: "Uploaded file must be an image" },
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
    const buffer = Buffer.from(await file.arrayBuffer());
    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const uploaded = await uploadToImageKit({
      file: buffer,
      fileName: filename,
      folder,
      tags: tags.length > 0 ? tags : ["thegamerx"],
      useUniqueFileName: true,
    });

    return NextResponse.json({
      success: true,
      message: "Image uploaded to ImageKit.io",
      file: uploaded,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to upload image";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const { fileId, tags } = body;

    if (!fileId) {
      return NextResponse.json(
        { success: false, message: "fileId is required" },
        { status: 400 }
      );
    }

    const updated = await updateImageKitFile(fileId, {
      tags: Array.isArray(tags) ? tags : [],
    });

    return NextResponse.json({
      success: true,
      message: "Image metadata updated on ImageKit.io",
      file: updated,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update image";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId");

    if (!fileId) {
      return NextResponse.json(
        { success: false, message: "fileId query param is required" },
        { status: 400 }
      );
    }

    await deleteFromImageKit(fileId);

    return NextResponse.json({
      success: true,
      message: "Image deleted from ImageKit.io",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete image";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
