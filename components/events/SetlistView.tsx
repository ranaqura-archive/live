import type { SetlistItemInput } from "@/lib/types";
import { pad2 } from "@/lib/format";
import { SectionDivider } from "@/components/ui/Divider";

/** Numbered setlist with ENCORE dividers. MC rows are shown without numbers. */
export function SetlistView({ items }: { items: Pick<SetlistItemInput, "title" | "section" | "note">[] }) {
  let n = 0;
  return (
    <ol>
      {items.map((item, i) => {
        const newSection = item.section !== "main" && (i === 0 || items[i - 1].section !== item.section);
        if (item.section === "mc") {
          return (
            <li key={i} className={newSection ? "mt-3" : ""}>
              {newSection && <SectionDivider section={item.section} />}
              <div className="setlist-row">
                <span className="num opacity-60">MC</span>
                <span className="text-sm font-semibold text-ink-muted">{item.note || "MC"}</span>
              </div>
            </li>
          );
        }
        n += 1;
        return (
          <li key={i} className={newSection ? "mt-3" : ""}>
            {newSection && <SectionDivider section={item.section} />}
            <div className="setlist-row">
              <span className="num">{pad2(n)}</span>
              <span className="font-bold">
                {item.title}
                {item.note && <span className="ml-2 text-xs font-semibold text-ink-muted">{item.note}</span>}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
