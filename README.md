# 山海经

原文、今译、清代古图、延伸书目的《山海经》阅读站，与[诗经网站](https://github.com/wisemonkey1990/poetry-site)同属一套水墨设计语言。

## 内容来源

| 内容 | 来源 |
| --- | --- |
| 原文与郭璞注 | [维基文库《山海经》](https://zh.wikisource.org/wiki/山海經)（四库全书本，公有领域），繁体转简体（opencc-js），页面可切换繁/简 |
| 今译 | [国学梦](https://www.guoxuemeng.com/guoxue/shanhaijing/)，按段落与原文对齐；个别段落原站无今译，页面不显示今译栏 |
| 补译 | 国学梦缺今译的段落由本站据原文补译，存于 `src/data/site-translations.json`，页面标「本站补译」 |
| 生僻字字体 | [字雲 Jigmo](https://kamichikoichi.github.io/jigmo/)（CC0）子集，`python3 scripts/build-rare-font.py <Jigmo 目录>` 生成，文字数据变动后需重跑 |
| 配图 | 清·吴任臣《增补绘像山海经广注》（乾隆五十一年金阊书业堂刻本，多伦多大学藏本，[Internet Archive](https://archive.org/details/q_063_zengbu_v01_0001)），公有领域；已裁切并统一为白底墨线 |

## 开发

```sh
npm i --legacy-peer-deps
npm run build     # 生成 dist/
npm run preview   # http://localhost:4173
npm run check     # lint + test + build
```

数据整理脚本（下载、对齐、裁图）存放于 `docs/pipeline/`，仅作留档，路径需按本机调整。

## 部署

推送到 `main` 后由 GitHub Actions 部署到 Cloudflare Workers（需要仓库 secrets `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`；可选变量 `SITE_URL` 用于生成 sitemap）。
