import { Metadata } from "next";
import { connectToDatabase } from "@/lib/db/mongodb";
import { publicProfileService } from "@/server/services/public-profile.service";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;

  try {
    await connectToDatabase();
    const profile = await publicProfileService.getPublicProfileByUsername(username);

    if (profile.isPrivate) {
      return {
        title: `${profile.user.displayName} (@${profile.user.username}) — CodeSync`,
        description: `View ${profile.user.displayName}'s private developer profile on CodeSync.`,
      };
    }

    const title = `${profile.user.displayName} (@${profile.user.username}) — CodeSync Developer Profile`;
    const description = `${profile.user.displayName} has solved ${
      profile.stats?.totalSolved ?? 0
    } coding problems with ${
      profile.stats?.streak ?? 0
    }-day streak on CodeSync. View verified solutions, mastery, and badges.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "profile",
        siteName: "CodeSync",
        images: profile.user.profileImage ? [profile.user.profileImage] : [],
      },
      twitter: {
        card: "summary",
        title,
        description,
        images: profile.user.profileImage ? [profile.user.profileImage] : [],
      },
    };
  } catch {
    return {
      title: "Developer Profile — CodeSync",
      description: "Explore verified developer coding profiles, solutions, and achievements on CodeSync.",
    };
  }
}

export default function PublicProfileLayout({ children }: LayoutProps) {
  return <>{children}</>;
}
