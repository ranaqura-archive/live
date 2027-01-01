# ラナキュラ LIVE ARCHIVE

ラナキュラのライブ情報（イベント・会場・持ち時間・セットリスト）を記録するファン製データベースです。

- **イベント / 会場 / 持ち時間** の登録は管理者（GitHub OAuth 認証）のみ
- **セットリスト** はログイン不要の匿名申請。管理者が承認したものだけが公開される
- **イベント情報**（未登録のライブや会場・持ち時間など）も匿名で申請でき（`/propose/event`）、管理者が承認すると会場・イベント・出演が登録される
- **ご要望・誤りの報告** も匿名で受け付けます（`/propose/request`）。サイトには公開されず、管理者が `/admin/requests` で確認して「対応済み」にします
- **MY RECORD**（`/me`）: ライブごとに撮った **チェキ・写メの枚数と動画の本数** をメンバー別（＋「囲み」）に自分だけの記録として残せます。メールアドレスも SNS アカウントも不要で、「新しくはじめる」のときに一度だけ表示される **復元コード** で別の端末にも引き継げます。イベントページの下部で入力し、`/me` で合計と内訳を見ます。記録はその人にしか見えず、管理画面にも出ません。イベントごとの記録は **記念画像（JPEG 1080×1080）** として保存・共有できます。いつでも `/me` からアカウントごと削除できます
- 同じ日に **複数回ステージに立った** 場合は、1つのイベント内でステージ（出演）ごとに持ち時間・SE・セットリストを管理。日付がまたがるイベントは 1 日ずつ別のイベントとして登録。同じステージで複数回出演しただけの場合は、ライブ（1本目・2本目）ごとに別々の枠で表示し、ステージ数には数えません
- ファンが管理する Google スプレッドシートから **過去のセットリストを一括取込** 可能（会場シートと日付＋イベント名で照合）
- **年別のランキング**（会場別の出演回数 / 楽曲の披露回数）を `/ranking` で表示

> このサイトはファンが運営する非公式のデータベースです。グループ・事務所とは関係ありません。

## 技術スタック

| 役割 | 技術 |
|---|---|
| フレームワーク | Next.js 16 (App Router) on [vinext](https://github.com/cloudflare/vinext) |
| 実行環境 | Cloudflare Workers（`@cloudflare/vite-plugin`） |
| DB | Cloudflare D1 (SQLite) |
| UI | Tailwind CSS v4 / zod / Server Actions |
| 管理者認証 | GitHub OAuth + HMAC 署名 Cookie |
| 利用者アカウント | 復元コードによる匿名アカウント（メールアドレス・SNS は使わない）+ HMAC 署名 Cookie。DB にはコードのハッシュのみ保存 |

`cloudflare.config.ts` が Worker・D1・シークレットの定義です（wrangler.jsonc は使いません）。

## データモデル

```
venues (会場)
events (イベント: 名称・種別・会場・チケット・公式URL。開場・開演は記録しません)
  └─ appearances (出演=ステージ: 日付・ラベル・持ち時間・SE・会場 ※イベントと違う会場の場合のみ)
       └─ setlist_items (採用済みセットリスト: 曲順・区分・メモ)
       └─ setlist_proposals (セットリスト申請: pending / approved / rejected)
songs (曲名マスタ: オートコンプリート用。採用・取込時に自動追加)
event_proposals (イベント情報の申請: イベント名・会場・出演 (stages_json) ・出典など。承認すると会場・イベント・出演を作成)
requests (ご要望・誤りの報告: 種別・内容・対象ページ・お名前。open / done のみ。サイトには公開しない)
users (MY RECORD の利用者: 復元コードの SHA-256 ハッシュ・任意の表示名)
  └─ my_records (MY RECORD: 利用者 × イベント × 対象 (メンバー名 or「囲み」) のチェキ枚数・写メ枚数・動画本数。本人にしか見せない)
account_attempts (アカウントの作成・復元の試行: IP のハッシュと種別・時刻のみ。24時間より古い行は記録のついでに削除)
```

- `events.event_date` は最初の出演日（一覧の並び順用）。管理者保存時に同期される
- 種別は **単独 / 対バン / その他** の3つ。取込では持ち時間が「単独」か、ライブ名に 単独・ワンマン・ツアー などを含むライブを 単独、それ以外（フェスを含む）を 対バン にします
- 複数ステージの例: `Mr.&Ms.BOX!!!`（同日に2回）→ 「Ms.BOX」「Mr.BOX」。日付がまたがるイベント（TIF など）は 1 日ずつ別のイベントです
- 同じ日のステージごとに会場が違う場合（例: `Mr.&Ms.BOX!!!` の Mr.BOX は duo MUSIC EXCHANGE）は、そのステージに会場を設定できます。イベント詳細に会場が表示され、その会場のページにも出演が載ります
- 1出演につき採用セットリストは1つ。承認するとそのステージのセットリストが置き換わる
- 同じステージで複数回出演した場合（例: `Blooming Day vol.2 -Valentine-` の 10分 + 25分）は、ライブごとに 1 出演として登録し、2本目以降に `same_stage = 1` を立てます。各ライブが持ち時間・SE・セットリストを持った別々の枠（見出し `STAGE 1` / `SAME STAGE`）で表示され、ステージ数・会場ランキングでは 1 ステージとして数えます。管理画面では 2本目以降の「同じステージ」にチェックを入れます

## セットアップ（ローカル開発）

必要: Node.js 20+ / npm

```bash
npm install
cp .dev.vars.example .dev.vars   # 中身を編集（下記）
npm run db:migrate               # ローカル D1 にテーブル作成
npm run db:seed                  # 任意: 初期データ（曲名・会場・2027/1/12 ワンマン）
npm run dev                      # http://localhost:3001
```

`.dev.vars` に設定する変数（`cloudflare.config.ts` で `bindings.secret()` として宣言済み）:

| 変数 | 内容 |
|---|---|
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth App の認証情報 |
| `ADMIN_GITHUB_LOGINS` | 管理者にする GitHub のログイン名（カンマ区切り） |
| `SESSION_SECRET` | 32文字以上のランダム文字列（セッション Cookie の署名用） |
| `RATE_LIMIT_SALT` | 別のランダム文字列（申請者の IP をハッシュ化するための塩。アカウント作成・復元の制限にも使います） |

生成例: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### GitHub OAuth App の作成

1. https://github.com/settings/developers → **New OAuth App**
2. Authorization callback URL: `http://localhost:3001/api/auth/callback`（本番は `https://<本番ドメイン>/api/auth/callback`）
3. 発行された Client ID / Secret を `.dev.vars` に設定
4. `ADMIN_GITHUB_LOGINS` に自分の GitHub ログイン名を入れる

### MY RECORD のアカウント（復元コード）

外部サービスを使わない匿名アカウントです。`/me` の「新しくはじめる」で作成すると、**復元コード**（英数字 24 文字、`XXXX-XXXX-XXXX-XXXX-XXXX-XXXX` の形）が **そのとき一度だけ** 表示され、「メモしました ▶」でログインします。ログイン状態は署名付き Cookie（30日）で持ち、Cookie が切れたり別の端末で使ったりするときは「復元コードで引き継ぐ」にコードを入力します。

- DB に保存するのはコードの SHA-256 ハッシュ（`users.code_hash`）だけです。**コードを失い、ログイン状態も残っていないアカウントは、運営者でも復元できません**（`/terms`・`/privacy` に書いてあります。文章は公開前に見直してください）
- ログイン中であれば「新しいコードを発行」で、古いコードを無効にして発行し直せます
- 総当たり防止として、作成は 1時間あたり 5回/IP、復元は 10回/IP まで（`account_attempts` に IP のハッシュを最大24時間保存。件数は `lib/accounts.ts` の定数で変更）
- 生成・正規化・ハッシュ化は `lib/accounts.ts`、Cookie は管理者セッションと同じ `lib/session.ts` の署名方式（ドメイン分離あり）です
- ローカル開発では接続元 IP が取れないため、レート制限はかかりません
- **記念画像**（`components/me/RecordImage.tsx`）は利用者のブラウザの Canvas で描いて JPEG に書き出すだけで、サーバーでの画像生成も外部サービスもストレージも使いません（運営コストゼロ。Worker の CPU も消費しません）。対応端末では Web Share API で共有でき、投稿テキストは `#ranaqura_live_archive` のみになります（X のハッシュタグはハイフンで切れるため、アンダースコアを使います）

以前の X (Twitter) ログインは、X API の無料プランでは利用者情報の取得（`GET /2/users/me`）が使えない（Pay Per Use の登録が必要）ため廃止しました。Worker に残っている `X_CLIENT_ID` / `X_CLIENT_SECRET` はもう使わないので、`npx cf workers secrets delete X_CLIENT_ID`（`X_CLIENT_SECRET` も同様）で削除して構いません。

### 過去セットリストの取込（スプレッドシート）

Google スプレッドシート（閲覧権限があれば URL だけでOK）または xlsx / CSV ファイルから SQL を生成し、D1 に適用します。ブック全体を xlsx として取得するため、**セットリストシートと会場シートの両方**を読みます。

```bash
# 1) SQL を生成（db/import/<年>-setlists.sql）
npm run import:sheet -- "https://docs.google.com/spreadsheets/d/<ID>/edit" --year 2026
#    またはファイルを指定（.xlsx / .csv）
npm run import:sheet -- ./setlists.xlsx --year 2026

# 2) ローカルに適用（d1_imports テーブルで管理、1回だけ実行される）
npm run db:import
```

シートは見出し行で自動認識します。うまくいかない場合は `--sheet` / `--venues-sheet` でシート名を、`--venues` で会場リストの別ファイルや URL を指定してください。

| シート | 見出し | 役割 |
|---|---|---|
| セットリストシート | `No.` / `日付` / `ライブ` / `持ち時間` / `曲数` / `SE` / `1`〜`25` | 登録するライブと曲順 |
| 会場シート | `日付` / `ライブ` / `会場` | 各ライブの会場名 |

取込ルール（`scripts/import-sheet.mjs`）:

- **セットリストシートにある行**をライブとして登録します。**会場シートにしかない行**（オフ会・特典会・チェキ会など）は、持ち時間・セットリストなしの **その他** のイベントとして登録します（公開ページではセットリストの申請ボタンを出さず、ランキングにも数えません）
- 会場は会場シートの行と **日付＋ライブ名** で照合して設定します。曖昧な一致は警告として表示します
- 会場シートにないライブは、イベント名から判別できる分のみ設定します（Spotify O-EAST / KANDA SQUARE HALL / Shibuya LOVEZ）。それ以外は **「会場未確認」** という仮の会場に入るので、管理画面で修正してください
- 会場シートで表現できない訂正（同じ日のステージごとに会場が違う場合など）はスクリプト内の `STAGE_FIXES` に書いてから再生成します（例: `Mr.&Ms.BOX!!!` の Ms.BOX / Mr.BOX）
- 取込済みのデータを後から直すときは、何度実行しても安全な UPDATE を書いたファイル（例: `db/import/2026-updates.sql`）を追加して `npm run db:import:remote` で適用します。ファイル名は `d1_imports` テーブルで管理されるため、同じファイルは 1 回しか実行されません
- `MC` 行 / `EN`（アンコール開始）/ `x`（終端）/ `曲名(メモ)` を解析
- **同じ日の同じライブは 1 イベント＋複数ステージ** として登録（「1回目」「2回目」）。日付がまたがる同名ライブは **1 日ずつ別イベント** にします（1 日目のイベント id は従来どおり）
- **No. のない行**（日付・ライブ名も空で、曲だけが書かれた行）は、直前のライブの **同じ日の 2 ステージ目** として取り込みます
- ただし **同じステージで複数回出演しただけ** のライブは、スクリプト内の `SAME_STAGE_SETS`（`ライブ名@初日日付`）に登録してください。各行がそのまま 1 出演（「1本目」「2本目」、それぞれの持ち時間・SE・セットリスト）として取込まれ、2本目以降は `same_stage = 1` になります（例: `Blooming Day vol.2 -Valentine-`、`でびぱっぱ夏祭2026〜東の陣〜`）
- 同じ日のステージで会場が違う場合は、そのステージに会場を持ちます
- `持ち時間` が数値なら持ち時間（分）、`単独` なら出演の備考に記録
- 会場の都道府県・市区はスクリプト内の `VENUE_LOCATIONS` 表で補完します。表にない会場は空欄になるので、管理画面の会場編集で入力してください
- 日付・ライブ名が空の行はスキップし、警告として表示します

### 取込済み DB にステージを追加する

スプレッドシートに後からステージ行が増えた場合は、全件ファイルを再生成したうえで、差分だけを書いたファイルも作ります。

```bash
# 全件ファイル（新規 DB 向き）を更新
npm run import:sheet -- "<スプレッドシートのURL>" --year 2026
# 取込済み DB 向けの差分（指定した出演 id 以降だけ。何度適用しても安全）
npm run import:sheet -- "<スプレッドシートのURL>" --year 2026 --appearances-from 10161 --out db/import/2026-stage-continuations.sql
npm run db:import        # ローカル / --remote で本番
```

差分には、追加されるステージと、同じイベントの既存ステージのラベル（「1回目」）が含まれます。追加ステージが新しいイベント（会場シートのみの行など）に属する場合は、その会場とイベントも作成する文が入ります（既にあれば何もしません）。

## デプロイ（Cloudflare Workers）

Cloudflare アカウント（無料プランで可）を用意し、プロジェクトのディレクトリで実行します。

```bash
# 1) Cloudflare にログイン（ブラウザが開きます）
npx cf auth login

# 2) 本番用 D1 データベースを作成 → 表示された id を cloudflare.config.ts の DB に設定
npx cf d1 create --name ranaqura-live-archive-db

# 3) 初回デプロイ。Worker がまだ存在しないため、シークレットはファイルで渡します（下記）
npx cf deploy --secrets-file ../ranaqura-secrets.txt
#    → 表示される https://ranaqura-live-archive.<アカウント>.workers.dev を控える
npm run cf:types                                   # 型再生成（任意）

# 4) 本番 DB にテーブル作成とデータを投入
npm run db:migrate:remote                          # テーブル作成
npm run db:seed:remote                             # 任意: 曲名・会場・2027/1/12 ワンマン
npm run db:import:remote                           # 2026年までのセットリスト（会場つき）

# 5) 動作を確認したらシークレットファイルを削除する

# 6) 2 回目以降のデプロイ（シークレットは Worker 側に保存済みなのでファイルは不要）
npm run deploy
```

スキーマを変更したリリース（マイグレーションを追加したもの）は、**先に本番 DB へ `npm run db:migrate:remote`（取込データの修正があれば続けて `npm run db:import:remote`）を実行してから** `npm run deploy` してください。新しいコードは追加した列を参照するため、順番が逆だと公開ページがエラーになります。

### ビルド後の静的ファイルのキャッシュ（`public/_headers`）

`/_next/static/*`（ハッシュ付きの JS / CSS）のキャッシュ規則は `public/_headers` で `max-age=0, must-revalidate`（ETag で再検証）にしています。vinext の既定では 1 年の immutable キャッシュが書き出されますが、Cloudflare はこの規則を **404 応答にも適用**するため、デプロイの切り替えの瞬間に見つからなかったファイルがブラウザに 1 年「存在しない」として残り、その後そのブラウザだけ画面が動かなくなります。このファイルは削除しないでください。

デプロイ後に「特定のブラウザだけ読み込みに失敗する」「更新しても直らない」場合は、そのブラウザのキャッシュに古い 404 が残っています。スーパーリロード（Ctrl + Shift + R）かサイトのキャッシュ削除で直ります。

### D1 の無料枠

D1 の無料プランは **1 日あたり 500 万行まで**の読み込みで、超えると翌日 09:00（JST）まで DB を使うページがエラーになります。一覧ページは毎回 `venues` の集計（`listVenues`）を実行するため、会場ごとに相関サブクエリーを回す書き方だと 1 閲覧あたり数万行を読んでしまいます。クエリーを追加するときは `EXPLAIN QUERY PLAN` で全件スキャンの有無を確認してください。使用量は Cloudflare のダッシュボード（Workers & Pages → D1）で確認できます。

### シークレットファイル（初回デプロイのみ）

`NAME=value` を 1 行に 1 つ書いたテキストファイルです。**リポジトリの外**に置き、デプロイ後に削除してください。

| 変数 | 値 |
|---|---|
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth App の認証情報（下記） |
| `ADMIN_GITHUB_LOGINS` | 管理者にする GitHub のログイン名（カンマ区切り） |
| `SESSION_SECRET` / `RATE_LIMIT_SALT` | それぞれ別のランダム文字列（生成例は上記） |

後から変更するときは Worker が存在するので、`npx cf workers secrets update <NAME>`（対話式）で 1 つずつ更新できます。

### 本番用 GitHub OAuth App

デプロイの前に作り、デプロイ後に本番 URL を登録します（コールバックURLは後から追記できます）。

1. https://github.com/settings/developers → **New OAuth App**
2. Application name は任意。Homepage URL は何でも構いません（後で本番 URL に直します）。Authorization callback URL にはまず `http://localhost:3001/api/auth/callback` を入れて登録します（ローカル開発用）
3. Client ID と、**Generate a new client secret** で作った Secret（一度しか表示されません）をシークレットファイルに記入してデプロイ
4. デプロイで表示された本番 URL を Homepage URL に設定し、Authorization callback URL に `https://<本番ドメイン>/api/auth/callback` を 1 行追加します（複数行可。localhost の行は残して構いません）
5. `https://<本番ドメイン>/login` から GitHub でログインして `/admin` が開けば完了です

`cloudflare.config.ts` の D1 id はシークレットではないので、設定後にコミットして構いません。

`cloudflare.config.ts` のプレースホルダー D1 id（`8f1c2a3e-…`）のままではリモート操作は実行できません（誤操作防止）。

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー（ローカル D1 は `.cloudflare/state` に保存） |
| `npm run build` / `npm run start` | 本番ビルド / ローカルプレビュー |
| `npm run typecheck` | 型チェック |
| `npm run db:migrate[:remote]` | `migrations/*.sql` を適用 |
| `npm run db:seed[:remote]` | `db/seed.sql` を1回だけ適用 |
| `npm run db:import[:remote]` | `db/import/*.sql` を1回だけ適用 |
| `npm run import:sheet -- <URL or xlsx/csv> [--year YYYY] [--venues <URL or file>] [--appearances-from ID --out file]` | スプレッドシート（セットリスト＋会場）から取込 SQL を生成。`--appearances-from` は取込済み DB 向けの差分 |

## ディレクトリ

```
app/                公開ページ (/, /events, /venues, /ranking, /propose, /propose/event, /propose/request, /me (MY RECORD), /terms, /privacy) と管理画面 (/admin/*: ダッシュボード / セットリスト申請 / イベント申請 / ご要望 / イベント / 会場)、API (/api/auth/*: 管理者の GitHub OAuth と、MY RECORD の Cookie を消す /api/auth/me/logout)
proxy.ts            /admin/* を GitHub OAuth セッションで保護
components/         UI（ゲームのダイアログ風パネル、セットリスト表示、フォーム） / me/ (MY RECORD の入力パネル・復元コードの表示・記念画像・アカウント削除)
lib/                db.ts (D1 クエリ) / session.ts (Cookie 署名) / auth.ts (管理者・利用者の取得) / accounts.ts (復元コードの生成・正規化・ハッシュ化とレート制限の定数) / members.ts (メンバーと記録対象) / validation.ts (zod) / format.ts
migrations/         D1 スキーマ
db/seed.sql         任意の初期データ / db/import/ に取込 SQL
scripts/            d1.mjs (cf CLI ラッパー) / import-sheet.mjs (スプレッドシート取込) / xlsx.mjs (依存なしの xlsx 読み取り)
public/             ogp.png (SNS 共有用カード画像) / favicon.svg / _headers (ビルド後の静的ファイルのキャッシュ規則。下記)
```

## カスタマイズ

- サイト名・公式リンク・リポジトリURL・本番 URL（`url`）: `lib/site.ts`
- SNS で共有したときのカード: 画像は `public/ogp.png`（1200×630）を差し替えるだけ。タイトルと説明文は各ページの metadata から自動で作られます（絶対 URL は `lib/site.ts` の `url` を基準にします）
- 色（メンバーカラー・パステル）: `app/globals.css` の `@theme`
- 匿名送信のレート制限（既定: 1時間あたり5件/IP。セットリスト申請・イベント情報申請・ご要望の合算）: `lib/rate-limit.ts`
- MY RECORD アカウントの作成・復元のレート制限（既定: 1時間あたり 作成5回・復元10回/IP）: `lib/accounts.ts`
- MY RECORD で記録できる対象（メンバー7人と「囲み」・表示色）: `lib/members.ts`。DB の `my_records.target_key` に名前をそのまま保存するため、追加は `RECORD_TARGETS` への追記で済みます（マイグレーション不要）

## ライセンス

MIT
