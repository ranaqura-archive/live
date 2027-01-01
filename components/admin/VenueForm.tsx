"use client";

import { useActionState } from "react";
import { saveVenueAction, type VenueFormState } from "@/app/admin/venues/actions";
import type { Venue } from "@/lib/types";
import { keepFormValues } from "@/components/ui/formReset";
import { FieldError, LABEL, SubmitButton } from "@/components/admin/Form";

const PREFECTURES = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県",
  "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
  "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県",
  "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
];

export function VenueForm({ venue }: { venue?: Venue }) {
  const [state, formAction, pending] = useActionState<VenueFormState, FormData>(saveVenueAction, {});

  return (
    <form action={formAction} onReset={keepFormValues} className="grid gap-4 sm:grid-cols-2" noValidate>
      {venue && <input type="hidden" name="id" value={venue.id} />}

      <div className="sm:col-span-2">
        <label className={LABEL} htmlFor="name">
          会場名 <span className="text-candy-deep">*</span>
        </label>
        <input id="name" name="name" defaultValue={venue?.name ?? ""} required maxLength={80} className="field" placeholder="Spotify O-EAST" />
        <FieldError message={state.errors?.name} />
      </div>
      <div>
        <label className={LABEL} htmlFor="kana">
          ふりがな（並び順・検索用）
        </label>
        <input id="kana" name="kana" defaultValue={venue?.kana ?? ""} maxLength={80} className="field" placeholder="すぽてぃふぃ おーいーすと" />
      </div>
      <div>
        <label className={LABEL} htmlFor="capacity">
          キャパシティ
        </label>
        <input id="capacity" name="capacity" type="number" min={0} defaultValue={venue?.capacity ?? ""} className="field" placeholder="1300" />
        <FieldError message={state.errors?.capacity} />
      </div>
      <div>
        <label className={LABEL} htmlFor="prefecture">
          都道府県
        </label>
        <select id="prefecture" name="prefecture" defaultValue={venue?.prefecture ?? ""} className="field cursor-pointer font-bold">
          <option value="">未選択</option>
          {PREFECTURES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL} htmlFor="city">
          市区町村
        </label>
        <input id="city" name="city" defaultValue={venue?.city ?? ""} maxLength={40} className="field" placeholder="渋谷区" />
      </div>
      <div className="sm:col-span-2">
        <label className={LABEL} htmlFor="address">
          番地以降
        </label>
        <input id="address" name="address" defaultValue={venue?.address ?? ""} maxLength={120} className="field" placeholder="宇田川町28-2" />
      </div>
      <div>
        <label className={LABEL} htmlFor="url">
          公式サイトURL
        </label>
        <input id="url" name="url" type="url" defaultValue={venue?.url ?? ""} maxLength={300} className="field" placeholder="https://" />
        <FieldError message={state.errors?.url} />
      </div>
      <div>
        <label className={LABEL} htmlFor="note">
          備考
        </label>
        <input id="note" name="note" defaultValue={venue?.note ?? ""} maxLength={500} className="field" placeholder="最寄り駅、レイアウトなど" />
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold sm:col-span-2">
          {state.error}
        </p>
      )}

      <div className="sm:col-span-2">
        <SubmitButton className="disabled:opacity-60">{pending ? "保存中…" : venue ? "保存する" : "会場を登録"}</SubmitButton>
      </div>
    </form>
  );
}
