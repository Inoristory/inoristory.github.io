# inoristory.github.io

[GitHub Pages 站点](https://inoristory.github.io/)使用 [AnZhiYu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu) 主题，仓库保存的是已经生成的静态文件。

| 路径 | 内容 |
| --- | --- |
| [`/`](https://inoristory.github.io/) | 楪之语的博客首页，沿用 Misaka Home 的 AnZhiYu 轮播、文章卡片和侧栏布局。16 篇从 Halo 迁移的文章保留现有 `/posts/<slug>/` 链接。 |
| [`/misaka/`](https://inoristory.github.io/misaka/) | [Misaka Home](https://misaka.sakurakoi.top/) 静态复刻入口，原归档、追番和友链等子页面路径保持不变。 |
| `/inori/` | 兼容旧入口，跳转到个人博客首页。 |

## 本地预览

站点使用根绝对路径。请从仓库根目录启动静态服务，不要直接双击 HTML 文件。

```bash
python -m http.server 8000
```

打开 <http://localhost:8000/> 或 <http://localhost:8000/misaka/>。仓库里没有 Hexo 源文稿或生成配置；替换整站生成产物时，请保留博客入口和对应元数据，避免覆盖这里的改动。

## 资源与索引

- `_vendor/` 存放本地化的第三方资源。评论、部分追番封面和友链头像等仍依赖外部服务，不保证完全离线可用。
- 二维码脚本使用 npm 上固定版本的 `qrcodejs@1.0.0`；许可证与脚本同目录。
- `/sitemap-inori.xml` 只列出个人博客入口和 16 篇迁移文章。`/sitemap.xml` 是保留的原站快照，不作为本站 sitemap 提交。
- 原站镜像内容仍保留原作者署名和原站 canonical；迁移文章的 canonical 和分享地址指向当前 GitHub Pages 文章。

## 性能维护

- 主题的本地搜索只在打开搜索框时读取 `search.xml`；同一次访问中复用已加载的索引，不提前下载。
- 复刻站导航标志按小图用途优化，继续使用原资源路径。文章封面 `/img/cover/6.webp` 使用仓库自带的同尺寸优化版。

界面保留 Misaka Home / AnZhiYu 的原布局。精选轮播在鼠标悬停、键盘聚焦或切到后台时暂停，并遵循系统的「减少动态效果」设置。已移除指向旧站的 Waline 评论接口和未配置的 51.la 访问统计；留言板保留原站入口，本站不会把访客评论提交给旧服务。
