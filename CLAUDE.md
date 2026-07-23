# CLAUDE.md — 英語発音矯正アプリ プロジェクト指示書

このファイルはAIコーディングアシスタント（Claude）がプロジェクトのルールと文脈を正確に把握するための指示書です。
開発中は常にこのファイルの内容を最優先で遵守してください。

---

## 1. Project Overview

**目的**: 予算ゼロ（完全無料枠のみ）で構築するiOS向け英語発音矯正Webアプリ

**ターゲットプラットフォーム**: iOS Safari / PWA / Capacitor WebView

**コア機能**:
- マイク入力・音声録音（パーミッション管理含む）
- 音声認識・テキスト化（STT: Web Speech API `SpeechRecognition`）
- 発音スコアリングおよびAIによる改善フィードバック
- お手本音声の再生（TTS: Web Speech API `SpeechSynthesis`）

---

## 2. Tech Stack

| レイヤー | 技術 | 備考 |
|---|---|---|
| Frontend | Next.js (App Router, TypeScript) | PWA または Capacitor でiOSアプリ化 |
| Styling | Tailwind CSS | モバイルファースト・レスポンシブ必須 |
| 音声認識 / TTS | Web Speech API | 完全無料・ブラウザ標準 |
| AI フィードバック | Gemini API / Claude API | 無料枠（Free Tier）のみ使用 |
| Backend / DB / Auth | Supabase | Free Plan |
| Deployment | Vercel | Free Plan |
| パッケージマネージャー | pnpm（優先）/ npm / yarn | |

**重要**: 上記スタック外の有料サービス・従量課金サービスは一切導入禁止。

---

## 3. Development Commands

```bash
pnpm dev          # 開発サーバー起動
pnpm build        # プロダクションビルド
pnpm lint         # ESLint チェック
pnpm type-check   # TypeScript 型チェック（tsc --noEmit）
pnpm test         # テスト実行（設定済みの場合）
```

---

## 4. Coding Conventions

### モバイルファースト (必須)
- すべてのUIコンポーネントはスマートフォン画面（iOS Safari / WebView）を最優先で設計・実装する
- Tailwind CSSのブレークポイントは `sm:` → `md:` → `lg:` の順でデスクトップを拡張する方向で記述する
- Apple Human Interface Guidelines（HIG）の操作感・タッチターゲットサイズ（最小44×44px）を意識する
- `viewport` メタタグ・Safe Area（`env(safe-area-inset-*)`) を必ず考慮する

### TypeScript
- `any` 型の使用を禁止する。型が不明な場合は `unknown` を使い、型ガードで絞り込む
- Props・レスポンス・ドメインオブジェクトには必ず `interface` または `type` を定義する
- `tsconfig.json` の `"strict": true` を維持する

### エラーハンドリング
以下のシナリオに対して、必ずユーザーに伝わるUI（トースト・インラインメッセージ等）を実装する:
- マイクアクセス拒否 (`NotAllowedError`)
- Web Speech API 非対応ブラウザ
- ネットワーク切断・タイムアウト
- AI API レート制限・クォータ超過（無料枠上限）

---

## 5. Strict Rules & Prohibitions

### console.log の残存禁止【重要】
- 本番コードに `console.log` / `console.debug` / `console.info` を残さないこと
- デバッグログが必要な場合は、環境変数で制御するロガーを抽象化して使用すること

```typescript
// OK: 環境変数で制御するロガー
const logger = {
  debug: (...args: unknown[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.debug(...args);
    }
  },
};

// NG: 直接 console.log を使用
console.log('debug info'); // 禁止
```

### 完全無料枠の死守
- OpenAI Whisper・OpenAI GPT（有料プラン）・AWS・GCP 等、従量課金が発生するサービスは使用禁止
- 音声認識・TTS は Web Speech API を最優先とする
- AI API は Gemini API（無料枠）または Claude API（無料枠）のみ使用する
- 無料枠の上限に近づいた場合は、ユーザーへのグレースフルな通知UIを実装する

### ハードコード禁止
- APIキー・シークレット・エンドポイントURLは必ず `.env.local` で管理する
- `.env.local` は `.gitignore` に含め、リポジトリにコミットしないこと
- コード中にキーをハードコードした場合は即時修正する

### 破壊的変更の禁止
- 動作中の既存機能を壊すリファクタリングは実施しない
- 変更前に影響範囲を必ず確認し、既存のインターフェース・APIを維持する
- 大きな変更が必要な場合は、変更計画をユーザーに提示してから実装する

---

## 6. File Structure (参考)

```
/
├── app/                    # Next.js App Router
│   ├── layout.tsx
│   ├── page.tsx
│   └── (features)/
│       └── pronunciation/
├── components/             # 再利用可能UIコンポーネント
│   ├── ui/                 # 汎用UI（Button, Toast等）
│   └── pronunciation/      # 機能特化コンポーネント
├── lib/
│   ├── speech/             # Web Speech API ラッパー
│   ├── ai/                 # AI API クライアント
│   └── supabase/           # Supabase クライアント
├── hooks/                  # カスタムReact Hooks
├── types/                  # TypeScript 型定義
├── .env.local              # 環境変数（Git管理外）
└── CLAUDE.md               # このファイル
```

---

## 7. Key Constraints Summary

| 項目 | ルール |
|---|---|
| 予算 | 完全無料枠のみ。有料サービス導入禁止 |
| ログ | `console.log` 本番残存禁止 |
| 型安全 | `any` 禁止・`strict: true` 維持 |
| 環境変数 | `.env.local` 管理・ハードコード禁止 |
| 既存機能 | 破壊的変更禁止 |
| UIターゲット | iOS Safari / モバイルファースト最優先 |
