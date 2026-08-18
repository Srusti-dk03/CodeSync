import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { syncUserWithDatabase } from "@/lib/db/services/user-service";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await currentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "User identity not found in Clerk" },
        { status: 404 }
      );
    }

    const primaryEmail = user.emailAddresses.find(
      (e) => e.id === user.primaryEmailAddressId
    )?.emailAddress || user.emailAddresses[0]?.emailAddress || "";

    const name =
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      "Developer";

    const dbUser = await syncUserWithDatabase({
      clerkId: user.id,
      email: primaryEmail,
      name,
      profileImage: user.imageUrl,
    });

    return NextResponse.json({
      success: true,
      user: {
        clerkId: dbUser.clerkId,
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
