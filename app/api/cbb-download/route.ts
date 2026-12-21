import { NextRequest, NextResponse } from "next/server";
import { decryptPackage, verifyCbbToken } from "@/lib/cbb/delivery";
import { CBB_PACKAGE } from "@/lib/cbb/package-data";

// Serves the product ZIP only for a valid, unexpired personal link from the delivery email.
export async function GET(req: NextRequest) {
  const v = verifyCbbToken(new URL(req.url).searchParams.get("t"));
  if (!v.ok) {
    return NextResponse.redirect(new URL(`/claude-banaalei-bayit/download?e=${v.reason}`, req.url));
  }
  let zip: Buffer;
  try {
    zip = decryptPackage(CBB_PACKAGE);
  } catch (e) {
    console.error("[cbb] decrypt failed", e);
    return new NextResponse("שגיאה זמנית. כתבי לנו ונשלח את הקובץ.", { status: 500 });
  }
  const name = encodeURIComponent(CBB_PACKAGE.fileName);
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="claude-banaalei-bayit.zip"; filename*=UTF-8''${name}`,
      "Content-Length": String(zip.length),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
