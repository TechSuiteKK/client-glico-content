# HTMLパーツ集（毎日ビテツ コラム記事）

すべてインラインstyleで完結させる（Shopifyのブログ本文に貼るため）。クラス名・`<style>` に依存しない。色・余白はここに書いたものを変えない。色の意味は `SKILL.md` の「7. 色」を参照。

`（ ）` で囲んだ部分を差し替えて使う。

---

## 記事ファイルの外枠

記事は1つのHTMLファイルにする。プレビュー用の外枠の中に、①Shopifyの「画像」欄・「タイトル」欄に入れる部分（タイトル画像・H1）と、②Shopifyの本文に貼る部分を分けて置く。**Shopifyに貼るのは「本文ここから」〜「本文ここまで」の間だけ。**

```html
<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>（記事タイトル）</title>
<meta name="description" content="（120字前後の記事の説明）">
<!-- プレビュー用の外枠。Shopifyにはこの<style>は貼らない（本文はすべてインラインstyleで完結） -->
<style>
  body { margin: 0; background: #ffffff; color: #333333; font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif; }
  .preview { max-width: 760px; margin: 0 auto; padding: 24px 16px 80px; }
</style>
</head>
<body>
<div class="preview">

<!-- ▼ Shopify：アイキャッチ画像欄・タイトル欄に入れる部分（本文には貼らない） -->
<p style="margin:0 0 20px;"><img src="img/（NN_title）.jpg" alt="（記事タイトル）" width="1536" height="1024" style="width:100%;height:auto;display:block;border-radius:8px;"></p>
（H1）
<!-- ▲ ここまで -->

<!-- ▼ Shopify 本文ここから（HTML編集モードで貼り付け）
  ※ img/ の画像はShopifyの「ファイル」にアップロードし、src をアップロード後のURLに差し替える -->
（リード文 → 監修者情報 → この記事でわかること → 目次 → 本文H2… → よくある質問 → まとめ → 参考文献 → FAQPage構造化データ）
<!-- ▲ Shopify 本文ここまで -->

</div>
</body>
</html>
```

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

## 画像（H2直下・AI生成）

```html
<p style="margin:0 0 20px;"><img src="img/（NN_h2-1）.jpg" alt="（画像の内容を1文で）" width="1536" height="（余白を切った後の高さ）" style="width:100%;height:auto;display:block;border-radius:8px;"></p>
```

## 商品画像（shop.glico.com の画像＋LPリンク必須・横幅いっぱい）

```html
<p style="margin:0 0 20px;"><a href="https://shop.glico.com/pages/lp-icreo-spc-bitetsu100"><img src="https://shop.glico.com/cdn/shop/files/（bitetsu_a001.jpg）" alt="（例: 毎日ビテツ キャロット＆アップル・フルーツミックス・オレンジの3種類）" width="1080" height="1080" style="width:100%;height:auto;display:block;border-radius:8px;"></a></p>
```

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
  <ul style="margin:0;padding:14px 18px 14px 38px;">
    <li style="color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論1）</span></li>
    <li style="color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論2）</span></li>
    <li style="color:#E60014;margin:0;font-size:15px;line-height:1.8;"><span style="color:#333333;">（結論3）</span></li>
  </ul>
</div>
```

## 目次

```html
<div style="background:#FAFAFA;border:1px solid #E5E5E5;border-radius:8px;margin:0 0 40px;padding:16px 20px;">
  <p style="margin:0 0 8px;font-size:15px;font-weight:bold;color:#333333;">目次</p>
  <ol style="margin:0;padding-left:1.6em;">
    <li style="color:#E60014;margin:0 0 6px;font-size:15px;line-height:1.7;"><a href="#（sec1）" style="color:#333333;text-decoration:none;">（H2見出し）</a></li>
    <!-- 最後の li は margin:0 -->
  </ol>
</div>
```

## 箇条書き（点が赤）

```html
<ul style="margin:0 0 20px;padding-left:1.4em;">
  <li style="color:#E60014;margin:0 0 8px;font-size:16px;line-height:1.8;"><span style="color:#333333;"><strong>（ラベル）</strong>：（説明）</span></li>
  <li style="color:#E60014;margin:0;font-size:16px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
</ul>
```

`li` に赤を付け、中身の `span` で文字色を戻す（点だけが赤になる）。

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
    <li style="padding:9px 0;border-bottom:1px dashed #F3C6CA;"><label style="display:flex;align-items:flex-start;gap:12px;cursor:pointer;font-size:15px;line-height:1.7;color:#333333;"><input type="checkbox" style="flex:0 0 auto;width:20px;height:20px;margin:3px 0 0;accent-color:#E60014;cursor:pointer;"><span>（項目）</span></label></li>
    <!-- 最後の li は border-bottom なし：<li style="padding:9px 0;"> -->
  </ul>
</div>
```

## 見出し帯付きボックス（注意・補足）

```html
<div style="border:2px solid #E60014;border-radius:8px;margin:0 0 20px;overflow:hidden;">
  <p style="margin:0;background:#E60014;color:#ffffff;font-size:15px;font-weight:bold;padding:10px 16px;">（ボックスの見出し）</p>
  <ul style="margin:0;padding:14px 18px 14px 38px;">
    <li style="color:#E60014;margin:0 0 8px;font-size:15px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
    <li style="color:#E60014;margin:0;font-size:15px;line-height:1.8;"><span style="color:#333333;">（項目）</span></li>
  </ul>
</div>
```

## ボタン（本文H2・まとめの末尾。FAQには置かない。文言・遷移先は SKILL.md の段階表に従う）

```html
<div style="margin:36px 0 8px;text-align:center;">
  <p style="margin:0 0 10px;font-size:14px;font-weight:bold;color:#E60014;">＼ （短い説明） ／</p>
  <a href="（遷移先URL）" style="display:inline-block;position:relative;box-sizing:border-box;width:100%;max-width:400px;padding:16px 48px;background:#E60014;color:#ffffff;font-size:16px;font-weight:bold;line-height:1.5;text-decoration:none;border-radius:999px;box-shadow:2px 4px 0 #C8C8C8;">（ボタン文言）<span style="position:absolute;right:24px;top:50%;width:9px;height:9px;margin-top:-5px;border-top:2px solid #ffffff;border-right:2px solid #ffffff;transform:rotate(45deg);"></span></a>
</div>
```

## よくある質問（質問文をH3に。折りたたみ）

```html
<details style="border:1px solid #E5E5E5;border-radius:8px;margin:0 0 12px;background:#ffffff;">
  <summary style="cursor:pointer;padding:14px 16px;line-height:1.6;"><h3 style="display:inline;margin:0;padding:0;border:none;font-size:16px;font-weight:bold;color:#333333;"><span style="color:#E60014;">Q.</span> （質問文）</h3></summary>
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
  <ul style="margin:0;padding:14px 18px 14px 38px;">
    <li style="color:#E60014;margin:0 0 8px;font-size:13px;line-height:1.8;word-break:break-all;"><span style="color:#333333;">（組織名）「（文献名）」（<a href="（URL）" target="_blank" rel="noopener" style="color:#E60014;">（URL）</a>）</span></li>
  </ul>
</div>
```
