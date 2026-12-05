import type { Metadata } from "next";
import { PointsExplorer } from "@/components/points-explorer";

export const metadata: Metadata = {
  title: "Points",
};

export default function PointsPage() {
  return <PointsExplorer />;
}
