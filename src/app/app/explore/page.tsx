import { Compass } from "lucide-react";
import { ComingSoonPlaceholder } from "@/components/common/coming-soon-placeholder";

export default function ExplorePage() {
  return (
    <ComingSoonPlaceholder
      title="Explore"
      description="Discover public teams, community challenges, and active developers."
      icon={Compass}
      step="Step 2"
    />
  );
}
