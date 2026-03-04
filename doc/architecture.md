# アーキテクチャドキュメント

## ディレクトリ構成

```
market-dashboard/
├── PROMPT.md           # 要求仕様
├── README.md           # プロジェクト概要
├── CONVERSATION.md     # 対話ログ
├── Dockerfile          # コンテナイメージ定義
├── docker-compose.yml  # コンテナ実行設定
├── .gitignore          # 除外ファイル設定
├── doc/
│   └── architecture.md # 本ドキュメント
└── src/
    ├── index.html      # メインページ
    ├── styles.css      # スタイルシート
    ├── app.js          # メインアプリケーション
    ├── data-service.js # データ取得サービス
    └── summary.html    # プロンプト要約ページ
```

## 使用ライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| Chart.js | 4.x (CDN) | チャート描画 |
| nginx | alpine | 静的ファイル配信 |

※ フロントエンドはバニラJavaScriptで実装

## コンテナレベルのデータフロー

```mermaid
flowchart LR
    subgraph External["外部サービス"]
        CG[CoinGecko API]
    end

    subgraph Container["Docker Container"]
        NG[nginx:80]
        subgraph Static["静的ファイル"]
            HTML[index.html]
            CSS[styles.css]
            JS[app.js / data-service.js]
        end
    end

    subgraph Client["ブラウザ"]
        BR[Browser]
    end

    BR -->|HTTP:8082| NG
    NG --> Static
    BR -->|HTTPS| CG
```

## モジュールレベルのデータフロー

```mermaid
flowchart TB
    subgraph UI["UI Layer"]
        HTML[index.html]
        CSS[styles.css]
    end

    subgraph App["Application Layer"]
        APP[App<br/>app.js]
        CHART[Chart.js]
    end

    subgraph Data["Data Layer"]
        DS[DataService<br/>data-service.js]
        MOCK[Mock Data<br/>株価/為替/コモディティ]
        API[CoinGecko API<br/>仮想通貨]
    end

    HTML --> APP
    CSS --> HTML
    APP --> DS
    APP --> CHART
    DS --> MOCK
    DS --> API
```

## データ更新シーケンス

```mermaid
sequenceDiagram
    participant User
    participant App
    participant DataService
    participant CoinGecko

    User->>App: ページ読み込み
    App->>App: showSkeletons()
    App->>DataService: updateAllData()

    par 並列取得
        DataService->>DataService: getStockIndices() (mock)
        DataService->>DataService: getForexData() (mock)
        DataService->>CoinGecko: getCryptoData()
        CoinGecko-->>DataService: crypto prices
        DataService->>DataService: getCommoditiesData() (mock)
        DataService->>DataService: getMarketStatus()
    end

    DataService-->>App: all data
    App->>App: render panels
    App->>User: display dashboard

    loop 30秒ごと
        App->>DataService: updateAllData()
        DataService-->>App: updated data
        App->>User: refresh display
    end
```

## チャート表示シーケンス

```mermaid
sequenceDiagram
    participant User
    participant App
    participant DataService
    participant ChartJS

    User->>App: 項目クリック
    App->>App: openChart(item)
    App->>DataService: generateChartData(price, period)
    DataService-->>App: chart data
    App->>ChartJS: new Chart(config)
    ChartJS-->>User: チャート表示

    User->>App: 期間ボタンクリック
    App->>App: changePeriod(period)
    App->>DataService: generateChartData(price, newPeriod)
    DataService-->>App: chart data
    App->>ChartJS: destroy + new Chart
    ChartJS-->>User: チャート更新
```

## 市場ステータス判定ロジック

| 市場 | タイムゾーン | 営業時間 | 営業日 |
|-----|------------|---------|-------|
| 東京 | Asia/Tokyo | 09:00-15:00 | 月-金 |
| NY | America/New_York | 09:30-16:00 | 月-金 |
| ロンドン | Europe/London | 08:00-16:30 | 月-金 |
| 仮想通貨 | - | 24時間 | 毎日 |
| 為替 | UTC | 日22:00-金22:00 | - |

## レスポンシブブレークポイント

| 画面幅 | グリッド列数 |
|-------|------------|
| > 1200px | 4列 |
| 769px - 1200px | 2列 |
| ≤ 768px | 1列 |
