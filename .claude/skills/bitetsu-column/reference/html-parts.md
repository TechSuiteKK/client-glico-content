# HTMLパーツ集（毎日ビテツ コラム記事）

すべてインラインstyleで完結させる（Shopifyのブログ本文に貼るため）。クラス名・`<style>` に依存しない。色・余白はここに書いたものを変えない。色の意味は `SKILL.md` の「7. 色」を参照。

`（ ）` で囲んだ部分を差し替えて使う。

---

## 記事ファイルの外枠（確認用モック）

記事は1つのHTMLファイルにする。**基準記事（`glico-mockup-html.vercel.app/column-iron-checklist.html`）の外枠をそのまま使う。** 上から、お知らせバー → ヘッダー → パンくず → 本文（`<article class="col-main">`）→ サイドバー（`<aside class="col-side">`）→「読みもの TOPへ戻る」→ ブランドタブ → フッター。

本文の中は、①Shopifyの「画像」欄・「タイトル」欄に入れる部分（タイトル画像・H1）と、②Shopifyの本文に貼る部分に分ける。**Shopifyに貼るのは「本文ここから」〜「本文ここまで」の間だけ。**

```html
<p style="margin:0 0 20px;"><img src="img/NN_title.jpg" alt="（記事タイトル）" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:8px;"></p>
（H1）
<!-- ▲ ここまで -->

<!-- ▼ Shopify 本文ここから（HTML編集モードで貼り付け）
  ※ img/ の画像はShopifyの「ファイル」にアップロードし、src をアップロード後のURLに差し替える -->
（リード文 → 監修者情報 → この記事でわかること → 目次 → 本文H2… → よくある質問 → まとめ → 商品情報② → 参考文献 → 注釈 → FAQPage構造化データ）
<!-- ▲ Shopify 本文ここまで -->
```

- パンくず: `ホーム › 読みもの › （記事名）`
- サイドバー: 目次（H2と一致）＋ 商品情報③。PCのみ表示（960px以下で非表示）
- 一覧ページ（`index.html`）のカードはタイトル画像・タイトル・タグ「栄養」
- **Shopifyに貼る本文は全体を `<div style="max-width:760px;margin:0 auto;letter-spacing:0;">` で囲む**（モックの `.col-main` と同じ最大幅760px・中央寄せ・字間0）。囲まないとPCでテーマ幅いっぱいに広がり、テーマの字間指定で文字の間隔が広がる。

## H1（Shopifyのタイトル欄。プレビュー用）

```html
<h1 style="margin:0 0 24px;padding:0 0 14px;border-bottom:3px solid #E60014;font-size:1.7rem;font-weight:bold;line-height:1.45;color:#E60014;">（記事タイトル）</h1>
```

## 段落

```html
<p style="margin:0 0 20px;font-size:16px;line-height:1.9;color:#333333;">（本文）</p>
```

## H2（id は目次のアンカー）

```html
<h2 id="（sec1）" style="margin:56px 0 20px;padding:14px 18px;background:#E60014;color:#ffffff;border-radius:6px;font-size:1.35rem;font-weight:bold;line-height:1.5;">（見出し）</h2>
```

## H3

```html
<h3 style="margin:36px 0 14px;padding:4px 0 4px 14px;border-left:5px solid #E60014;color:#333333;font-size:1.15rem;font-weight:bold;line-height:1.5;">（見出し）</h3>
```

## 画像（H2直下・写実写真）

**写実的な写真・16:9（1536×864）・文字なし。** 人物は写さない（手元のみ可）。

```html
<p style="margin:0 0 20px;"><img src="img/NN_h2-1.jpg" alt="（写真に写っているもの）" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:8px;"></p>
```

- アイキャッチ（`NN_title.jpg`）だけは、写真の上に**左側の白カード**で文字を重ねる（タグ→見出し2行→短い赤線→サブコピー）。文字は生成AIに描かせず、画像処理で合成する。
- 画像内に文字・数字・ロゴ・透かし・商品パッケージを入れない。

## ハイライト（H3ごとに最大1つ・文単位）

```html
<span style="background:linear-gradient(transparent 40%, #FAE9DA 40%);"><strong>（強調する一文。）</strong></span>
```

## 監修者情報

```html
<div style="border:1px solid #E60014;border-radius:8px;margin:28px 0 20px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:13px;font-weight:bold;padding:7px 16px;">監修者情報</p>
  <div style="display:flex;gap:16px;align-items:flex-start;padding:16px 18px;">
    <div style="flex:0 0 64px;width:64px;height:64px;border-radius:50%;background:#FDF2F2;border:1px solid #F3C6CA;color:#E60014;font-size:12px;font-weight:bold;text-align:center;line-height:64px;">監修</div>
    <div>
      <p style="margin:0;font-size:13px;line-height:1.7;color:#666666;">（肩書き：確定後に記載）</p>
      <p style="margin:2px 0 0;font-size:18px;font-weight:bold;line-height:1.6;color:#333333;">監修者</p>
      <p style="margin:8px 0 0;font-size:13px;line-height:1.8;color:#333333;">（経歴1〜2文：確定後に記載）</p>
    </div>
  </div>
</div>
```

写真が確定したら丸いdivを次に置き換える:
`<img src="（写真URL）" alt="監修者 （氏名）" style="flex:0 0 64px;width:64px;height:64px;border-radius:50%;object-fit:cover;display:block;">`

## この記事でわかること

```html
<div style="border:1px solid #E60014;border-radius:8px;margin:0 0 28px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:13px;font-weight:bold;padding:7px 16px;">この記事でわかること</p>
  <ul style="list-style:disc;margin:0;padding:14px 18px 14px 38px;">
    <li style="list-style:disc;color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論1）</span></li>
    <li style="list-style:disc;color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論2）</span></li>
    <li style="list-style:disc;color:#E60014;margin:0;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論3）</span></li>
  </ul>
</div>
```

## 目次

```html
<div style="background:#FAFAFA;border:1px solid #E5E5E5;border-radius:8px;margin:0 0 40px;padding:16px 20px;">
  <p style="margin:0 0 8px;font-size:15px;font-weight:bold;color:#333333;">目次</p>
  <ol style="list-style:decimal;margin:0;padding-left:1.6em;">
    <li style="list-style:decimal;color:#E60014;margin:0 0 6px;font-size:15px;line-height:1.7;"><a href="#（sec1）" style="color:#333333;text-decoration:none;">（H2見出し）</a></li>
    <!-- 最後の li は margin:0 -->
  </ol>
</div>
```

## 箇条書き（点が赤）

```html
<ul style="list-style:disc;margin:0 0 20px;padding-left:1.4em;">
  <li style="list-style:disc;color:#E60014;margin:0 0 8px;font-size:16px;line-height:1.8;"><span style="color:#333333;"><strong>（ラベル）</strong>：（説明）</span></li>
  <li style="list-style:disc;color:#E60014;margin:0;font-size:16px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
</ul>
```

`li` に赤を付け、中身の `span` で文字色を戻す（点だけが赤になる）。

**Shopifyでは点・番号が消えるため、`ul`/`ol` と `li` の両方に `list-style` をインラインで指定する**（`ul`/`li` は `list-style:disc;`、`ol`/`li` は `list-style:decimal;`、チェックリストは `list-style:none;`）。テーマのCSSが `list-style:none` でリセットするため、指定がないと箇条書きの点・目次の番号が表示されない。

**テーマCSSが `li`・`label` に余白や字間を足すことがあるため、`li` には `padding:0;`（チェックリストは `margin:0;padding:9px 0;`）、チェックリストの `label` には `margin:0;padding:0;letter-spacing:0;` をインラインで付ける。**

## 表（角丸＋赤枠。すべての表をこの形にする）

罫線の付け方: ヘッダーの `th` は最後の列以外に白の縦線。本文は最後の列以外に `border-right`、2行目以降に `border-top`。外枠は包んでいる `div` が担当する（セルに外周の線を付けない）。

```html
<div style="overflow-x:auto;margin:0 0 8px;border:1px solid #E60014;border-radius:8px;">
<table style="width:100%;min-width:560px;border-collapse:collapse;font-size:15px;line-height:1.7;color:#333333;">
  <thead>
    <tr>
      <th style="background:#E60014;color:#ffffff;padding:10px 12px;text-align:left;border-right:1px solid rgba(255,255,255,0.4);">（見出し1）</th>
      <th style="background:#E60014;color:#ffffff;padding:10px 12px;text-align:left;border-right:1px solid rgba(255,255,255,0.4);">（見出し2）</th>
      <th style="background:#E60014;color:#ffffff;padding:10px 12px;text-align:left;">（見出し3・最後の列）</th>
    </tr>
  </thead>
  <tbody>
    <!-- 1行目：border-top なし -->
    <tr>
      <th scope="row" style="background:#FDF2F2;padding:10px 12px;text-align:left;font-weight:bold;border-right:1px solid #E5E5E5;">（行見出し）</th>
      <td style="padding:10px 12px;border-right:1px solid #E5E5E5;">（値）</td>
      <td style="padding:10px 12px;">（値・最後の列）</td>
    </tr>
    <!-- 2行目以降：border-top を付ける -->
    <tr>
      <th scope="row" style="background:#FDF2F2;padding:10px 12px;text-align:left;font-weight:bold;border-top:1px solid #E5E5E5;border-right:1px solid #E5E5E5;">（行見出し）</th>
      <td style="padding:10px 12px;border-top:1px solid #E5E5E5;border-right:1px solid #E5E5E5;">（値）</td>
      <td style="padding:10px 12px;border-top:1px solid #E5E5E5;">（値・最後の列）</td>
    </tr>
  </tbody>
</table>
</div>
<p style="margin:0 0 24px;font-size:12px;line-height:1.7;color:#666666;">出典：（組織名「資料名」）</p>
```

- 列が2列だけの表は `min-width:480px`。スマホでは横スクロールになる。
- 見出し帯付きの表（商品の栄養成分など）は、下の「見出し帯付きボックス」の中に `thead` なしの表を入れる（行見出し `#FDF2F2`、罫線は同じ付け方）。
- 表・リスト・ボックスは1つのH3に1つまで（SKILL.md「本文の装飾」）。

## チェックリスト（チェックを入れられる）

```html
<div style="border:2px solid #E60014;border-radius:8px;margin:0 0 20px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:15px;font-weight:bold;padding:10px 16px;">（チェックリスト名）</p>
  <ul style="list-style:none;margin:0;padding:6px 18px;">
    <li style="list-style:none;margin:0;padding:9px 0;border-bottom:1px dashed #F3C6CA;"><label style="display:flex;align-items:flex-start;gap:12px;margin:0;padding:0;cursor:pointer;font-size:15px;line-height:1.7;letter-spacing:0;color:#333333;"><input type="checkbox" style="flex:0 0 auto;width:20px;height:20px;margin:3px 0 0;accent-color:#E60014;cursor:pointer;"><span>（項目）</span></label></li>
    <!-- 最後の li は border-bottom なし：<li style="list-style:none;margin:0;padding:9px 0;"> -->
  </ul>
</div>
```

## 見出し帯付きボックス（注意・補足）

```html
<div style="border:2px solid #E60014;border-radius:8px;margin:0 0 20px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:15px;font-weight:bold;padding:10px 16px;">（ボックスの見出し）</p>
  <ul style="list-style:disc;margin:0;padding:14px 18px 14px 38px;">
    <li style="list-style:disc;color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
    <li style="list-style:disc;color:#E60014;margin:0;font-size:15px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
  </ul>
</div>
```

## 商品情報①（記事中。「食事で足りない分を補う」節の末尾に1つ）

**本文中の商品ボタンは作らない。** 商品の情報はこのブロックと②③だけに置く。

```html
<div style="margin:28px 0 12px;border:1px solid #F2C9CF;border-radius:10px;overflow:hidden;background:#ffffff;">
  <p style="margin:0;background:#FDF0F2;color:#C8102E;font-size:13px;font-weight:bold;padding:8px 16px;">グリコダイレクトショップの商品</p>
  <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;padding:18px;">
    <a href="https://shop.glico.com/products/gh-6718151" style="flex:0 0 230px;max-width:100%;"><img src="img/bitetsu-packs.jpg" alt="毎日ビテツ（オレンジ・キャロット＆アップル・フルーツミックス）" width="560" height="258" style="width:100%;height:auto;display:block;"></a>
    <div style="flex:1;min-width:220px;">
      <p style="margin:0 0 4px;font-size:12px;color:#666666;">栄養機能食品（鉄・亜鉛）</p>
      <p style="margin:0 0 8px;font-size:18px;font-weight:bold;color:#333333;">毎日ビテツ（100mL）</p>
      <p style="margin:0 0 8px;font-size:14px;line-height:1.8;color:#333333;">1本（100mL）で、1日分※の鉄（7.5mg）と亜鉛（10.0mg）、葉酸240μgが摂れる飲みきりサイズのドリンクです。味はオレンジ・キャロット＆アップル・フルーツミックスの3種類です。</p>
      <p style="margin:0 0 10px;font-size:11px;line-height:1.6;color:#777777;">※1日当たりの摂取目安量（1本）に含まれる量が、栄養素等表示基準値（18歳以上、基準熱量2,200kcal）に占める割合：鉄110%・亜鉛113%</p>
      <a href="#item" style="font-size:13px;color:#C8102E;">栄養成分・摂取の目安を見る ＞</a>
    </div>
  </div>
  <a href="https://shop.glico.com/products/gh-6719026" style="display:block;max-width:480px;margin:0 auto 18px;padding:0 18px;"><img src="img/bitetsu-trial-bnr.png" alt="まずは1週間おためし！ 7本セット 970円（税込）" width="680" height="202" style="width:100%;height:auto;display:block;"></a>
</div>
```

## 商品情報②（記事末尾・`id="item"`。まとめの後、参考文献の前）

見出し帯・導入文・栄養成分表・栄養機能表示ボックス・価格2プランは**基準記事のブロックをそのまま使う**（記事ごとに文言を変えない）。実物は `.handoff/ref/01.html` の `id="item"` を参照。

- 導入文（固定）: 「食事の見直しを基本にしながら、足りない分を補う選択肢のひとつとして、グリコダイレクトショップでは鉄・亜鉛・葉酸を配合した栄養機能食品「毎日ビテツ」を販売しています。1日1本（100mL）を目安にお飲みください。」
- 栄養機能表示ボックス（固定。文言を変えない・省略しない）:
  - 鉄は、赤血球を作るのに必要な栄養素です。
  - 亜鉛は、味覚を正常に保つのに必要な栄養素です。亜鉛は、皮膚や粘膜の健康維持を助ける栄養素です。亜鉛は、たんぱく質・核酸の代謝に関与して、健康の維持に役立つ栄養素です。
  - 1日当たりの摂取目安量：1本（100mL）／摂取の方法：1日1本を目安にお飲みください。
  - 摂取上の注意：本品は、多量摂取により疾病が治癒したり、より健康が増進するものではありません。亜鉛の摂り過ぎは、銅の吸収を阻害するおそれがありますので、過剰摂取にならないよう注意してください。1日の摂取目安量を守ってください。乳幼児・小児は本品の摂取を避けてください。鉄剤やサプリメントを飲んでいる方は、かかりつけの医者の指示に従ってください。
  - 本品は、特定保健用食品と異なり、消費者庁長官による個別審査を受けたものではありません。食生活は、主食、主菜、副菜を基本に、食事のバランスを。
- 価格2プラン: おためし7本セット 970円（税込・送料無料）／ 選べる30本セット 初回3,990円（税込・送料無料）。ボタンの高さを枠の下端でそろえる。

### 商品情報②の2つのボタン

`class` を付ける（テーマのカスタムCSSでホバー・押下の色を変えるため。`projects/2026-12_毎日ビテツ/shopify_custom_css.css` をテーマ設定のカスタムCSSに貼る）。

```html
<a class="bitetsu-btn bitetsu-btn--primary" href="https://shop.glico.com/products/gh-6719026" style="margin-top:auto;display:block;text-align:center;padding:13px 10px;border-radius:40px;font-weight:bold;font-size:15px;text-decoration:none;background:#E60014;color:#ffffff;border:2px solid #E60014;">おためしセットを見る</a>
<a class="bitetsu-btn bitetsu-btn--outline" href="https://shop.glico.com/products/gh-6718151" style="margin-top:auto;display:block;text-align:center;padding:13px 10px;border-radius:40px;font-weight:bold;font-size:15px;text-decoration:none;background:#ffffff;color:#E60014;border:2px solid #E60014;">30本セットを選ぶ</a>
```

- ホバー・押下の色（テーマのカスタムCSS。インラインstyleでは `:hover` / `:active` を書けないため）:
  - おためし（赤背景・白文字）: ホバー `#C8102E`／押下 `#A50D26`
  - 30本（白背景・赤文字・赤枠）: ホバー `#E60014` 背景・白文字／押下 `#C8102E` 背景・白文字
- テーマがリンクのホバー時に付ける下線・下辺の線（`text-decoration`・`box-shadow`・背景グラデーション・`::before`/`::after`）は同じCSSで消す。
- **記事HTML自体にも `<style>` ブロックを入れる**（外枠divの直後。`projects/2026-12_毎日ビテツ/shopify_custom_css.css` と同じ内容＋classなしでも `href` と `style*="border-radius:40px"` で一致させる指定）。Shopifyが `<style>` を残す環境なら、テーマのカスタムCSSなしでホバー・押下の色が効く。
- ボタンのインラインstyleには `text-decoration:none !important;box-shadow:none !important;background-image:none !important;` を入れて、テーマの下辺の線を打ち消す（`<style>` が消されても線は消える）。

## 商品情報③（サイドバー。PCのみ）

```html
  <div style="margin-top:16px;background:#ffffff;border:1px solid #F2C9CF;border-radius:8px;padding:14px 16px;font-size:13px;">
   <p style="margin:0 0 8px;font-weight:700;color:#C8102E;">グリコダイレクトショップの商品</p>
   <a href="https://shop.glico.com/products/gh-6718151"><img src="img/bitetsu-packs.jpg" alt="毎日ビテツ（オレンジ・キャロット＆アップル・フルーツミックス）" width="560" height="258" style="width:100%;height:auto;display:block;"></a>
   <p style="margin:8px 0 0;font-size:11px;color:#666;">栄養機能食品（鉄・亜鉛）</p>
   <p style="margin:0 0 4px;font-weight:700;font-size:15px;">毎日ビテツ（100mL）</p>
   <p style="margin:0 0 10px;color:#333;">おためし7本セット 970円（税込）</p>
   <a href="https://shop.glico.com/products/gh-6719026" style="display:block;text-align:center;background:#E60014;color:#fff;border-radius:30px;padding:9px;font-weight:700;text-decoration:none;">おためしセットを見る</a>
   <a href="#item" style="display:block;text-align:center;margin-top:8px;color:#C8102E;font-size:12px;">栄養成分・摂取の目安 ＞</a>
  </div>
```

## よくある質問（質問文をH3に。折りたたみ）

**H2の直後にリード文を置かない。** 見出しの次はすぐ1問目の `<details>`。

**ShopifyではテーマCSSに折りたたみの矢印が消されるため、`summary` に `list-style:none;` を付けたうえで、矢印「▶」を `span` で先頭に置く**（開閉で向きは変わらない）。

```html
<details style="border:1px solid #E5E5E5;border-radius:8px;margin:0 0 12px;background:#ffffff;">
  <summary style="list-style:none;cursor:pointer;padding:14px 16px;line-height:1.6;"><span style="display:inline-block;margin:0 8px 0 0;color:#333333;font-size:12px;line-height:1;vertical-align:middle;">▶</span><h3 style="display:inline;margin:0;padding:0;border:none;font-size:16px;font-weight:bold;color:#333333;"><span style="color:#E60014;">Q.</span> （質問文）</h3></summary>
  <div style="padding:12px 16px 16px;border-top:1px solid #F2F2F2;"><p style="margin:0;font-size:15px;line-height:1.8;color:#333333;"><span style="color:#E60014;font-weight:bold;">A.</span> （回答文）</p></div>
</details>
```

記事末尾に構造化データを置く（Shopifyで `<script>` が消える場合はテーマ側に設置）:

```html
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
  {"@type":"Question","name":"（質問文）","acceptedAnswer":{"@type":"Answer","text":"（回答文）"}}
]}
</script>
```

## 出典・注記（小さい文字）

```html
<p style="margin:0 0 24px;font-size:12px;line-height:1.7;color:#666666;">出典：（組織名「資料名」）</p>
```

## 参考文献

```html
<div style="border:1px solid #E60014;border-radius:8px;margin:48px 0 20px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:14px;font-weight:bold;padding:8px 16px;">参考文献</p>
  <ul style="list-style:disc;margin:0;padding:14px 18px 14px 38px;">
    <li style="list-style:disc;color:#E60014;margin:0 0 8px;font-size:13px;line-height:1.8;word-break:break-all;"><span style="color:#333333;">（組織名）「（文献名）」（<a href="（URL）" target="_blank" rel="noopener" style="color:#E60014;">（URL）</a>）</span></li>
  </ul>
</div>
```

## 注釈（全記事の末尾。参考文献の後・文言は固定）

先方指定の3行を**一字一句このまま**入れる（文言を変えない・省略しない）。

```html
<div class="article-notes" style="margin:36px 0 0;padding:18px 20px;background:#F7F7F7;border-radius:8px;">
  <p style="margin:0 0 6px;font-size:13px;line-height:1.8;color:#666666;">※本内容はこちらの記事を執筆した時点での情報をもとに記載しています。</p>
  <p style="margin:0 0 6px;font-size:13px;line-height:1.8;color:#666666;">※不安な点がありましたら、お近くもしくはかかりつけの医療機関等へ直接ご相談ください。</p>
  <p style="margin:0;font-size:13px;line-height:1.8;color:#666666;">※本サイトに掲載する情報には十分に注意を払っていますが、その内容について保証するものではありません。</p>
</div>
```
