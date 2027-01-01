import type { ReactNode } from "react";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Terms / privacy page: one panel, plain headings and lists in the site's rounded type. */
export function LegalPage({ title, en, children }: { title: string; en: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl">
      <SectionHeading title={title} en={en} accent={3} />
      <GamePanel tone="cream" className="p-6 sm:p-10">
        <div className="space-y-4 text-sm leading-relaxed text-ink [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-black [&_h3]:mt-5 [&_h3]:font-extrabold [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_a]:font-bold [&_a]:text-lav-deep [&_a]:underline [&_p:last-child]:font-bold">
          {children}
        </div>
      </GamePanel>
    </div>
  );
}
