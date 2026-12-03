# 岡山県 気象・災害オーバーレイシステム

OBS Studio のブラウザソース向けに、岡山県の気象警報・注意報・災害情報および速報テロップを表示する Web オーバーレイシステムです。
設定パネル（`index.html`）での操作内容が `localStorage` 経由で自動保存・同期されるため、**OBS 側のブラウザソース URL を毎回書き換えることなく**表示やスタイルを変更できます。

---

## システム構成

| ファイル・要素 | 役割 | 主な特徴 |
| :--- | :--- | :--- |
| `index.html` | 設定パネル・リアルタイムプレビュー | 2カラム構成、アコーディオン開閉、ボタン選択、レンジ＋数値入力同期、プリセット、`localStorage` 自動保存 |
| `obs.html` | OBS ブラウザソース用オーバーレイ | 透過背景、市町村チップのローテーション表示、速報テロップ表示、`localStorage` 監視による自動反映 |
| GAS Web アプリ | 災害データ配信エンドポイント | `?mode=active`（現在発表中の市町村一覧）と `?mode=alerts`（新着警報・注意報・地震情報）を JSON で返却 |

---

## 主な機能

### 1. 設定パネル（`index.html`）
* **2カラム構成（デスクトップ）:** 左側に設定項目、右側に追従するリアルタイムプレビューと OBS 用 URL 表示を配置（幅 960px 以下では縦積みに切替）。
* **アコーディオン式ブロック:** 「1. 基本・表示フィルタ」「2. 市町村チップのスタイル」「3. 速報テロップのスタイル」「リアルタイムプレビュー」「OBS ブラウザソース用 URL」の各カードを開閉可能。
* **ボタン選択UI:** プルダウン（`<select>`）を使わず、対象市町村（岡山県全域＋15市町村）、地震の最小震度しきい値（震度1+〜震度5弱+）、全体の縦位置（上部／下部）をボタンで選択。
* **スライダーと数値入力の同期:** チップ大きさ倍率・縦オフセット・背景不透明度・テロップフォントサイズ・テロップ上部余白行数をドラッグと数値入力の両方で調整可能。
* **プリセット・リセット:** 「標準プリセット」「警報のみ集中」「初期値に戻す」をワンクリックで適用。
* **リアルタイムプレビュー:** 速報テロップ表示のテスト切替や、サンプル市町村チップの順送り確認が可能。

### 2. オーバーレイ表示（`obs.html`）
* **市町村チップの切替表示:** 解除済み（`released: true`）や表示対象外の市町村を除外し、対象市町村のチップを `rotateSec`（既定 5秒）間隔で順番に表示。速報テロップ表示中はチップを一時非表示にして重複を防止。
* **速報テロップ表示:** 新着情報（`seenSet` 未登録 ID）を検知するとテロップを表示し、`duration`（既定 12秒）経過後に自動で閉じ、チップ表示へ復帰。
* **注意報フィルタ:** `showAdvisory` が `false` の場合、「注意報」を含む項目を除外し、警報・特別警報を中心に表示。
* **URL パラメータ優先:** `obs.html` の URL にクエリパラメータ（`?city=...&preview=1&debug=1` など）が指定されている場合は、そのパラメータが `localStorage` の値より優先。

---

## 設定項目の仕様

### `localStorage` キーと主な値

* **設定同期キー:** `okayama_obs_live_config_v1`
* **既読アラート管理キー:** `okayama_obs_seen_ids_v1`（直近 300 件の通知 ID を保持）

| キー名 | 既定値 | 説明 |
| :--- | :--- | :--- |
| `obsBaseUrl` | `""` | `obs.html` のベースURL（空欄時は現在の階層から自動推定） |
| `city` | `"ALL"` | 対象市町村コード（`"ALL"` または 7桁市町村コード） |
| `minSeismic` | `3` | 地震情報（`category === "earthquake"`）の最小震度スコアしきい値 |
| `position` | `"top"` | オーバーレイ全体の縦位置（`"top"` / `"bottom"`） |
| `showAdvisory` | `true` | `true` で注意報を表示、`false` で注意報を除外 |
| `chipScale` | `2` | 市町村チップの大きさ倍率 |
| `chipOffsetY` | `25` | 市町村チップの上部オフセット（`px`） |
| `chipAlpha` | `0.84` | 市町村チップ背景の不透明度（`0`〜`1`） |
| `rotateSec` | `5` | 市町村チップの切替間隔（秒、最小 `2`） |
| `chipBg` | `"#111827"` | 市町村チップ背景色（HEX） |
| `chipText` | `"#ffffff"` | 市町村チップ文字色（HEX） |
| `chipBorder` | `"#ef4444"` | 市町村チップ左ボーダー色（HEX） |
| `telopSize` | `32` | 速報テロップのフォントサイズ（`px`） |
| `telopTopLines` | `3` | 速報テロップ上部の余白行数（`1.5em × 行数`） |
| `duration` | `12` | 速報テロップの表示時間（秒、最小 `3`） |
| `telopText` | `"#ffffff"` | 速報テロップ文字色（HEX） |
| `telopStroke` | `"#000000"` | 速報テロップ縁取り影色（HEX） |
| `updatedAt` | `0` | 最終更新タイムスタンプ（ミリ秒・変更検知に使用） |

### 主な URL クエリパラメータ（`obs.html`）
* `?preview=1` — サンプルデータでチップと速報テロップを即時表示するテストモード。
* `?debug=1` — 右下にポーリング状態やエラーを表示するデバッグ表示。
* `?hideActive=1` — 現在発表中の市町村チップ帯を非表示。
* `?cat=warning,landslide,earthquake` — 表示対象カテゴリをカンマ区切りで指定。

---

## OBS Studio への組み込み手順

1. `index.html` と `obs.html` を同一オリジン（同じ Web サーバーや同じ GitHub Pages ディレクトリなど）に配置します。
2. ブラウザで `index.html` を開き、必要な設定を変更します（`okayama_obs_live_config_v1` に自動保存されます）。
3. OBS Studio の「ソース」で **ブラウザ** を追加します。
4. **URL** に `obs.html` の固定 URL（例: `https://.../obs.html`）を設定し、**幅**・**高さ**（例: `1920` × `1080`）を指定します。
5. 設定変更後は `index.html` 側を操作するだけで、`obs.html` が `2000ms` 間隔の監視または `storage` イベントで設定を自動反映します。

---

## 運用上の注意点

* **同一オリジン制約:** `localStorage` による自動同期は、`index.html` と `obs.html` が同じオリジン（プロトコル・ホスト・ポート）で開かれている場合に機能します。
* **既読管理（`okayama_obs_seen_ids_v1`）:** 一度表示されたアラート ID は `localStorage` に記録されます。同じアラートを再表示したい場合は、ブラウザの開発者ツール等から `okayama_obs_seen_ids_v1` を削除してください。
* **ポーリング間隔:** 本番モードでは `60,000ms`（60秒）ごとに GAS エンドポイントへ `?mode=active` と `?mode=alerts` を問い合わせます。

---

---

## データ取得方法の詳細

`obs.html` は外部の気象・災害 API をブラウザから直接呼び出すのではなく、Google Apps Script（GAS）で公開した Web アプリエンドポイント（`GAS_ENDPOINT_URL`）から JSON データを取得して描画します。

### 1. 通信エンドポイントと取得モード
* **エンドポイント:** `GAS_ENDPOINT_URL`（`https://script.google.com/macros/s/.../exec`）
* **キャッシュ制御:** `fetch(..., { cache: 'no-store' })` を使用し、古いレスポンスのキャッシュ利用を防止します。
* **取得モード:**
  * `?mode=active` — 現在発表中（および解除状態を含む）の市町村ごとの警報・注意報一覧を取得します。
  * `?mode=alerts` — 速報テロップ判定用のアラート一覧（警報・注意報・土砂災害・地震情報など）を取得します。

### 2. ポーリングとプレビューモードの動作
* **通常モード:** 初期読み込み時に `pollObsOverlay()` を実行したのち、`POLL_INTERVAL_MS`（`60 * 1000` ms = 60 秒間隔）で `setInterval` による定期取得を行います。`?mode=active` と `?mode=alerts` は `Promise.all` で並列取得されます。
* **プレビューモード（`?preview=1`）:** 外部通信は行わず、コード内のサンプルデータ（岡山市・倉敷市・総社市）で市町村チップと速報テロップを表示します。

### 3. `mode=active` から市町村チップ描画までの流れ
1. 取得した配列を `updateRotatableCities(activeList)` に渡します。
2. `city.released === true` の項目を除外します。
3. `matchesCity(city)` により、対象市町村（`runtimeConfig.city` が `'ALL'` 以外の場合は該当市町村コード、または `'3300000'` 岡山県域）に絞り込みます。
4. `filterKindsByAdvisory(city.kinds)` により、`showAdvisory` が `false` の場合は「注意報」を含む種別名を除外します。
5. 有効な `kinds` が 1 件以上残った市町村を `rotatableCities` とし、`startChipRotation()` で `rotateSec`（既定 5 秒）ごとに 1 件ずつ切り替えて表示します。速報テロップ表示中（`isTelopActive === true`）や `?hideActive=1` 指定時はチップ帯を一時非表示にします。

### 4. `mode=alerts` から速報テロップ表示までの流れ
1. **既読 ID 判定:** `okayama_obs_seen_ids_v1`（`localStorage` に直近 300 件保存）を参照し、`item.id` が未登録の要素のみを新着として扱います。処理した ID は即座に `okayama_obs_seen_ids_v1` へ保存されます。
2. **フィルタ判定（`matchesAlertFilter(item)`）:**
   * `category`（既定 `'warning'`）が URL パラメータ `?cat=`（既定 `warning,landslide,earthquake`）に含まれるかを確認します。
   * `category === 'earthquake'` の場合は `Number(item.maxSeismicScore) || 0` が `runtimeConfig.minSeismic`（既定 `3`）以上であるかを確認します。
   * `matchesCity(item)` で対象市町村に該当するかを確認します。
3. **テロップ生成と表示（`showNewsTelop(item)`）:** 条件を満たした最初の未読アイテムから `buildNewsSentence(item)` で文面を生成し、`duration`（既定 12 秒）秒間表示したあと自動で閉じます。

### 5. エラー表示とデバッグ出力
* 通信失敗・HTTP エラー・JSON パースエラー時は `console.error` に記録するとともに、画面右下の `.diag-note` にエラーメッセージを表示します。
* URL に `?debug=1` を付与すると、正常取得時も `OK active=... alerts=... (時刻)` の診断情報が右下に表示されます。
