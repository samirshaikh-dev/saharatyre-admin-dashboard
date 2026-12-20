import { notFound } from "next/navigation";
import { TyreCategoryView } from "@/components/tyres/tyre-category-view";
import { TYRE_CATEGORIES } from "@/lib/constants/tyres";

export function generateStaticParams() {
  return Object.keys(TYRE_CATEGORIES).map((category) => ({ category }));
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  const meta = TYRE_CATEGORIES[category];
  if (!meta) {
    return { title: "Tyres" };
  }
  return { title: meta.label };
}

export default async function TyreCategoryPage({ params }) {
  const { category } = await params;
  if (!TYRE_CATEGORIES[category]) {
    notFound();
  }

  return <TyreCategoryView category={category} />;
}
