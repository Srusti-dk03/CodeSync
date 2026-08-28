import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncUserWithDatabase } from "@/lib/db/services/user-service";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: User not authenticated" },
        { status: 401 }
      );
    }

    const meta = user.user_metadata || {};
    const name =
      meta.full_name ||
      meta.name ||
      [meta.first_name, meta.last_name].filter(Boolean).join(" ") ||
      user.email?.split("@")[0] ||
      "Developer";

    const profileImage = meta.avatar_url || meta.picture || "";

    const dbUser = await syncUserWithDatabase({
      supabaseUserId: user.id,
      email: user.email || "",
      name,
      profileImage,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: dbUser._id.toString(),
        supabaseUserId: dbUser.supabaseUserId,
        email: dbUser.email,
        name: dbUser.name,
        profileImage: dbUser.profileImage,
        createdAt: dbUser.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error("Error in user sync API:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
