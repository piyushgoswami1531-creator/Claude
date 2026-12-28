import { CardSkeletons } from "@/components/listing-card";

export default function Loading() {
  return (
    <div className="wrap pt-8 lg:pt-12">
      <div className="skeleton h-11 w-72 max-w-full" />
      <div className="mt-6 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12">
        <div className="skeleton hidden h-[32rem] lg:block" />
        <CardSkeletons />
      </div>
    </div>
  );
}
