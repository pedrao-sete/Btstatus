import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PointDetail } from "@/components/point-detail";
import { POINTS, getPoint } from "@/lib/points";

export function generateStaticParams() {
  return POINTS.map((point) => ({ id: point.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const point = getPoint(id);
  return { title: point?.name ?? "Point" };
}

export default async function PointPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const point = getPoint(id);
  if (!point) notFound();
  return <PointDetail point={point} />;
}
