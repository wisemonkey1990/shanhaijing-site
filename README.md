# 山海经

原文、今译、清代古图、延伸书目的《山海经》阅读站，与[诗经网站](https://github.com/wisemonkey1990/poetry-site)同属一套水墨设计语言。

## 内容来源

| 内容 | 来源 |
| --- | --- |
| 原文与郭璞注 | [维基文库《山海经》](https://zh.wikisource.org/wiki/山海經)（四库全书本，公有领域），繁体转简体（opencc-js），页面可切换繁/简 |
| 今译 | [国学梦](https://www.guoxuemeng.com/guoxue/shanhaijing/)，按段落与原文对齐；个别段落原站无今译，页面不显示今译栏 |
| 补译 | 国学梦缺今译的段落由本站据原文补译，存于 `src/data/site-translations.json`，页面标「本站补译」 |
| 字体 | 思源宋体（Noto Serif SC）、马善政楷书、生僻字用字雲 Jigmo（CC0），均按页面切子集，见下文 |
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

## 字体子集

为加快加载，字体按页面切成子集：多数页面共用的字放进公共文件（约 110KB，各页共享缓存），其余每页一个小文件（中位数约 10KB），清单在 `src/data/font-manifest.json`。子集里没有的字会自动回退到完整的 @fontsource 字体，所以文字改动后不会显示错，只是稍慢。改动文字较多后重新生成：

```sh
npm run build && npm run preview &
node scripts/fonts/collect-chars.cjs > /tmp/chars.json      # 需要 Playwright
python3 scripts/fonts/build-subsets.py /tmp/chars.json NotoSerifSC[wght].ttf MaShanZheng-Regular.ttf <Jigmo 目录>
```

源字体来自 github.com/google/fonts（ofl/notoserifsc、ofl/mashanzheng）和 kamichikoichi.github.io/jigmo，不放进仓库。

首页篇目封面由 `scripts/make-covers.py` 从古图中抠出主体生成，存于 `public/cover/`。
