# 宅建 一問一答トレーナー

宅地建物取引士試験向けの静的Webアプリです。

- `index.html` をブラウザで開くだけで動作します。
- iPhoneではSafariの「ホーム画面に追加」からアプリのように起動できます。
- TACの2026年度版PDF資料をもとにした一問一答を、暗号化データとして読み込みます。
- 回答履歴、正答率、復習マークはブラウザの `localStorage` に保存されます。

## iPhoneで使う方法

1. アプリをHTTPSで公開します。自分だけで使う場合は、Netlify、Vercel、GitHub Pagesなどの静的ホスティングで十分です。
2. iPhoneのSafariで公開URLを開きます。
3. 共有ボタンを押します。
4. 「ホーム画面に追加」を選びます。
5. ホーム画面の「宅建一問一答」アイコンから起動します。

ローカルPCの `http://127.0.0.1:5173/` はそのPC専用のURLです。iPhoneに入れるには、iPhoneからアクセスできるHTTPSのURLで公開してください。

## データについて

問題データは、ユーザーが指定したTACの2026年度版PDF資料から作成しています。公開リポジトリには平文の問題データを置かず、ブラウザ上で合言葉を入力して復号する構成にしています。PDF本文や問題データの利用は、配布元の利用条件・著作権表示に従ってください。

対象資料:

- https://bookstore.tac-school.co.jp/statics/dl_service/261011932/pdf/2026_minpounado.pdf
- https://bookstore.tac-school.co.jp/statics/dl_service/261011932/pdf/2026_takkengyouhou.pdf
- https://bookstore.tac-school.co.jp/statics/dl_service/261011932/pdf/2026_houreijounoseigen.pdf
- https://bookstore.tac-school.co.jp/statics/dl_service/261011932/pdf/2026_sonota.pdf
- https://bookstore.tac-school.co.jp/statics/dl_service/261011932/pdf/2026_hojuuronten.pdf
