# 日記・ジャーナリングアプリ（個人用）

自分が毎日無理なく使える、かわいくて使いやすい日記アプリ。参考は「毎日まめ」だが模倣しない。
利用者は持ち主1人。スマホは **iPhone**（優先）、PCでも同じデータを扱う。

## 今どこまで進んでいるか
→ `docs/progress.md` を最初に読む。作業の区切りでそこを更新する。

## 進め方の決まり
- 段階：要件整理 → 調査 → 設計 → **持ち主の確認** → 実装 → 使いながら改善。
- 提案は「決定済み／推奨案／要確認」に分けて出す。細かいことは自分で判断し、大きな決定・仕様変更だけ実装前に確認する。
- 決めたことは `docs/decisions/` に1件1ファイルで残す（理由つき）。
- 調査結果は `docs/research/` に保存し、同じ調査をくり返さない。

## 絶対に守ること
- **日記データを外部に送らない。** 解析・広告・利用状況の計測は入れない。外部CDNのフォントやスクリプトも読み込まない（同梱する）。
- 診断・治療をうたわない。心理学の効果は `docs/evidence-policy.md` の段階に従って書く。
- 分析では相関を因果のように表現しない。データが少ないときは結果を出さない。
- 記録しなかった日へのペナルティ、記録を強制する仕組みは作らない。
- 装飾・アニメーションより使いやすさを優先。OSの「動きを減らす」設定を守る。
- 画面・スクリーンショット・日記の内容を外部サービス（UXKIN など外部の MCP・プラグイン）に送らない。使うのは frontend-design と既存の Skill、プロジェクト内の `.claude/skills/`（pixel-art・diary-theme）だけ（`docs/decisions/0001`・`0006`）。テーマを足すときは diary-theme の手順に従う。
- 保存は `src/data/` の窓口だけを通す（保存方式を後で変えられるように）。データ形式とバックアップ形式には版番号を付ける。

## 資料の場所
- 要件：`docs/requirements.md`
- 決定の記録：`docs/decisions/`
- 調査結果：`docs/research/`
- 心理学の根拠と言葉づかい：`docs/evidence-policy.md`
- デザイン・テーマ・動き：`docs/design.md`
- `docs/` は公開しない。このリポジトリでは `.gitignore` で外し、`docs` フォルダ自体を非公開リポジトリ（natuna002708/diary-app-docs）として別にコミット・push する（`docs/decisions/0007`）

## コマンド
`C:\diary-app` で実行する。
- `npm install`：部品を入れる（最初の1回）
- `npm run dev`：手元で動かす（http://localhost:5173/diary-app/）
- `npm test`：テスト（Vitest、`tests/`）
- `npm run check`：型チェック（svelte-check）
- `npm run build`：公開用に組み立てる（`dist/`）。`npm run preview` で確かめられる
- `npm run icons`：`public/icon.svg` からアイコン一式を作り直す
- 公開：`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）が GitHub Pages に公開する
