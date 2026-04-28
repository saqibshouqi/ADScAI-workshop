import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/wrappers";
import { MenuService } from "@/lib/services/menu";

export const GET = withAuth(async () => {
  const items = await MenuService.list();
  return NextResponse.json(items);
});
