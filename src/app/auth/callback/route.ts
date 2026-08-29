import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncUserWithDatabase } from "@/lib/db/services/user-service";
import { getSiteUrl } from "@/lib/utils/url";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const { searchParams } = requestUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";

  let baseRedirectUrl = getSiteUrl();
  if (!isLocalEnv && forwardedHost) {
    baseRedirectUrl = `https://${forwardedHost}`;
  } else if (isLocalEnv && requestUrl.origin) {
    baseRedirectUrl = requestUrl.origin;
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.user) {
      const user = data.user;
      const meta = user.user_metadata || {};
      const fullName =
        meta.full_name ||
        meta.name ||
        [meta.first_name, meta.last_name].filter(Boolean).join(" ") ||
        user.email?.split("@")[0] ||
        "Developer";
      const profileImage = meta.avatar_url || meta.picture || "";

      try {
        await syncUserWithDatabase({
          supabaseUserId: user.id,
          email: user.email || "",
          name: fullName,
          profileImage,
        });
      } catch (syncErr) {
        console.warn("User sync in auth callback warning:", syncErr);
      }

      const cleanNext = next.startsWith("/") ? next : `/${next}`;
      return NextResponse.redirect(`${baseRedirectUrl}${cleanNext}`);
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${baseRedirectUrl}/sign-in?error=Authentication+callback+failed`);
}
