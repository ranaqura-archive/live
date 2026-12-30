"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { deleteVenue, saveVenue } from "@/lib/db";
import { fieldErrors, venueSchema } from "@/lib/validation";

export interface VenueFormState {
  errors?: Record<string, string>;
  error?: string;
}

/** Creates or updates a venue (admin only). */
export async function saveVenueAction(_prev: VenueFormState, formData: FormData): Promise<VenueFormState> {
  await requireAdmin();
  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : undefined;

  const parsed = venueSchema.safeParse({
    name: formData.get("name"),
    kana: formData.get("kana"),
    prefecture: formData.get("prefecture"),
    city: formData.get("city"),
    address: formData.get("address"),
    capacity: formData.get("capacity"),
    url: formData.get("url"),
    note: formData.get("note"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const venueId = await saveVenue(parsed.data, id);
  redirect(`/admin/venues?ok=venue_saved#venue-${venueId}`);
}

export async function deleteVenueAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const ok = Number.isInteger(id) && id > 0 ? await deleteVenue(id) : false;
  redirect(`/admin/venues?ok=${ok ? "venue_deleted" : "venue_in_use"}`);
}
