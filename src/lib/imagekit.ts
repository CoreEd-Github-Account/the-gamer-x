export interface ImageKitFile {
  fileId: string;
  name: string;
  filePath: string;
  url: string;
  thumbnail?: string;
  fileType?: string;
  mime?: string;
  size?: number;
  width?: number;
  height?: number;
  tags?: string[] | null;
  createdAt?: string;
  updatedAt?: string;
}

export function getImageKitConfig() {
  const publicKey =
    process.env.IMAGEKIT_PULIC_KEY ||
    process.env.IMAGEKIT_PUBLIC_KEY ||
    "";
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY || "";
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT || "";

  if (!privateKey) {
    throw new Error("IMAGEKIT_PRIVATE_KEY is not configured in .env");
  }

  return { publicKey, privateKey, urlEndpoint };
}

function getAuthHeader(): string {
  const { privateKey } = getImageKitConfig();
  const token = Buffer.from(`${privateKey}:`).toString("base64");
  return `Basic ${token}`;
}

export async function listImageKitFiles(options?: {
  path?: string;
  searchQuery?: string;
  limit?: number;
  skip?: number;
}): Promise<ImageKitFile[]> {
  const params = new URLSearchParams();
  if (options?.path) params.set("path", options.path);
  if (options?.searchQuery) params.set("searchQuery", options.searchQuery);
  params.set("limit", String(options?.limit ?? 100));
  params.set("skip", String(options?.skip ?? 0));
  params.set("sort", "DESC_CREATED");

  const res = await fetch(
    `https://api.imagekit.io/v1/files?${params.toString()}`,
    {
      headers: {
        Authorization: getAuthHeader(),
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ImageKit list failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? (data as ImageKitFile[]) : [];
}

export async function uploadToImageKit(params: {
  file: Buffer | Blob;
  fileName: string;
  folder?: string;
  tags?: string[];
  useUniqueFileName?: boolean;
}): Promise<ImageKitFile> {
  const form = new FormData();

  if (Buffer.isBuffer(params.file)) {
    const uint8 = new Uint8Array(params.file);
    form.append("file", new Blob([uint8]), params.fileName);
  } else {
    form.append("file", params.file, params.fileName);
  }

  form.append("fileName", params.fileName);
  if (params.folder) form.append("folder", params.folder);
  if (params.tags && params.tags.length > 0) {
    form.append("tags", params.tags.join(","));
  }
  form.append(
    "useUniqueFileName",
    params.useUniqueFileName === false ? "false" : "true"
  );

  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ImageKit upload failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as ImageKitFile;
}

export async function updateImageKitFile(
  fileId: string,
  updates: { tags?: string[] }
): Promise<ImageKitFile> {
  const res = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}/details`,
    {
      method: "PATCH",
      headers: {
        Authorization: getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ImageKit update failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as ImageKitFile;
}

export async function deleteFromImageKit(fileId: string): Promise<void> {
  const res = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: getAuthHeader(),
      },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ImageKit delete failed (${res.status}): ${errText}`);
  }
}
