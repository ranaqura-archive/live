import type { Metadata } from "next";
import { listSongs, listVenues } from "@/lib/db";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventForm } from "@/components/admin/EventForm";

export const metadata: Metadata = { title: "イベントを登録" };

export default async function NewEventPage() {
  const [venues, songs] = await Promise.all([listVenues(), listSongs()]);
  return (
    <>
      <SectionHeading title="イベントを登録" en="NEW QUEST" accent={0} />
      <GamePanel tone="aqua" className="p-5 sm:p-7">
        <EventForm
          venues={venues}
          songs={songs.map((s) => s.title)}
          appearances={[
            { label: "", date: "", stageStart: "", stageEnd: "", stageMinutes: "", usesSe: "", note: "", venueId: "", sameStage: false, items: [] },
          ]}
        />
      </GamePanel>
    </>
  );
}
