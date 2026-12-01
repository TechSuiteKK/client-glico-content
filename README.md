# client-content-template

顧客ごとの記事作成リポジトリ(`client-a-content`等)の元になるテンプレートリポジトリ。

このリポジトリ自体はcloneせず、GitHubの「Use this template」機能から新しい顧客リポジトリを作成して使う。

## 管理者向け: 新規顧客リポジトリの作成手順

1. 右上：このリポジトリのGitHub上で `Use this template` → `Create a new repository` を選択する
<img width="640" height="333" alt="image" src="https://github.com/user-attachments/assets/42102d6f-f3ff-4ef9-8cc1-df7127faf0c5" />

2. 右上：client-content-templateが選択されていることを確認
3. 真ん中：Owner で TechSuiteKK を選択（画像は権限の問題で私のアイコンになっていますが、管理者はTechSuiteKKの会社のアカウントで作成してください。）
4. リポジトリ名は一旦「client-顧客名-content」で作成してください。
5. 右下：必ず「Private」を確認（特に顧客情報が入るため要確認）
<img width="367" height="327" alt="image" src="https://github.com/user-attachments/assets/ffd5e165-6f45-453f-b9f2-6a489f580ccf" />

6. プラグインを持った状態でリポジトリが作られる
<img width="640" height="334" alt="image" src="https://github.com/user-attachments/assets/b4dbeebd-0406-4666-ad6b-3a2d807bc6cd" />


## ライター向け: 記事作成の始め方

1. 管理者が作成した顧客リポジトリ(`client-a-content`等)を `git clone` する
2. リポジトリのディレクトリでClaude Codeを起動する
3. `article-workflow` pluginが `claude-content-platform` マーケットプレイス経由で自動的に利用可能になる(未インストールの場合は初回起動時にインストールされる)
4. `CLAUDE.md` に記載された顧客のトンマナ・注意事項を踏まえて記事を作成する
5. 作成した記事は `articles/` 配下で管理する

## 構成

```
.claude/
└── settings.json   # マーケットプレイス参照 + 有効化するplugin一覧
CLAUDE.md             # 顧客固有情報(複製後に記入)
articles/             # 記事の置き場所
```

## pluginについて

このテンプレートはデフォルトで `article-workflow`(調査→執筆→レビュー→公開)のみを有効化している。

`wordpress-publisher`(WordPress公開)や `seo-analytics`(SEO分析)が必要な顧客リポジトリでは、`.claude/settings.json` の `enabledPlugins` に以下のように追記する。

```json
"enabledPlugins": {
  "article-workflow@claude-content-platform": true,
  "wordpress-publisher@claude-content-platform": true,
  "seo-analytics@claude-content-platform": true
}
```

plugin本体の更新は `claude-content-platform` リポジトリ側で一元管理されており、`autoUpdate: true` により各顧客リポジトリ側で追従作業を行う必要はない。更新を固定したい場合は `extraKnownMarketplaces` 側の `autoUpdate` を `false` にする。

WordPress等の認証情報は `.claude/settings.json` に書かず、`.env`(gitignore対象)で管理する。
