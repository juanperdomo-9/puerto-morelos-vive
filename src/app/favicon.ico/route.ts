import { GET as icon } from "../api/icon/[size]/route";

/** Browsers ask for /favicon.ico on pages without an icon link (card, panel): serve the app icon */
export function GET(req: Request) {
  return icon(req, { params: Promise.resolve({ size: "180" }) });
}
