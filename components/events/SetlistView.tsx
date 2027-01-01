import type { SetlistItemInput } from "@/lib/types";
import { pad2 } from "@/lib/format";
import { SectionDivider } from "@/components/ui/Divider";

/** Numbered setlist separated by rainbow lines (MC / ENCORE breaks carry no heading, only a note when there is one). */
export function SetlistView({ items }: { items: Pick<SetlistItemInput, "title" | "section" | "note">[] }) {
  let n = 0;
  return (
    <ol>
      {items.map((item, i) => {
        const newSection = item.section !== "main" && (i === 0 || items[i - 1].section !== item.section);
        if (item.section === "mc") {
          // An MC is just a break in the songs: the rainbow line, plus the note underneath when there is one.
          if (!newSection && !item.note) return null;
          return (
            <li key={i} className={newSection ? "mt-3" : ""}>
              {newSection && <SectionDivider section={item.section} />}
              {item.note && <p className={`${newSection ? "" : "mt-1 "}mb-3 text-xs font-semibold text-ink-muted`}>{item.note}</p>}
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
