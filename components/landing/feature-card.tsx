import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";

type FeatureCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export function FeatureCard({
  icon: Icon,
  title,
  description,
}: FeatureCardProps) {
  return (
    <Card className="h-full gap-0 rounded-xl border-[#e4e6e2] bg-white p-5 ring-0 md:p-6">
      <span className="mb-5 flex size-11 items-center justify-center rounded-lg bg-[#e7f8ee] text-[#087a49]">
        <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
      </span>
      <h3 className="text-lg font-medium leading-snug">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#5b625e] md:text-base">
        {description}
      </p>
    </Card>
  );
}
