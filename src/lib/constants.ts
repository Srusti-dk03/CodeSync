import {
  LayoutDashboard,
  Users,
  Compass,
  Trophy,
  Award,
  BarChart2,
  Activity,
  User,
} from "lucide-react";

export const APP_NAME = "CodeSync";
export const APP_TAGLINE = "Don't just solve it. Prove you understand it.";
export const APP_DESCRIPTION =
  "A social coding and accountability platform for developers who want to stay consistent and genuinely master their problem-solving skills.";

export interface NavItem {
  title: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  comingSoon?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/app",
    icon: LayoutDashboard,
  },
  {
    title: "Teams",
    href: "/app/teams",
    icon: Users,
  },
  {
    title: "Discover",
    href: "/app/discover",
    icon: Compass,
  },
  {
    title: "Challenges",
    href: "/app/challenges",
    icon: Trophy,
  },
  {
    title: "Badges",
    href: "/app/badges",
    icon: Award,
  },
  {
    title: "Leaderboard",
    href: "/app/leaderboard",
    icon: BarChart2,
  },
  {
    title: "Activity",
    href: "/app/activity",
    icon: Activity,
  },
  {
    title: "Profile",
    href: "/app/profile",
    icon: User,
  },
];
