![Intranet Nav logo](docs/logo.svg)

# Intranet Nav / 内网导航

给自托管工具做了一个静态入口页：Astro 构建出 HTML，nginx 直出，生产环境不跑 Node。里面还带两个小页面，密码生成器和演唱会行程页，输入都不发到服务器上。

- 入口页：一页放常用工具，工具卡在 `src/data/tools.ts` 里改。现有五张卡是示例，截图里的 `Homebase` 也是演示用的名字，换成自己的即可。
- `/password-generator/`：在浏览器本地算密码，4–32 位，不联网、不写存储、不读 cookie。
- `/concert-tracker/`：读本地 JSON 演出数据，画时间轴和倒计时，不外联。

部署脚本在 `deploy/scripts/`，带自动备份和失败回滚；nginx 配置示例在 `deploy/nginx/intranet-nav.conf`。部署时用 `<site-root>` 表示新侧站点根，HTTPS 走 `8443`；路径变量、严格 CSP 和构建门禁的细节见 [docs/operations.md](docs/operations.md) 和 [deploy/DEPLOY.md](deploy/DEPLOY.md)。

本地跑起来：

```bash
npm ci
npm run dev
```

构建与检查：

```bash
npm run build
npm run check:dist
npm test
```

需要 Node ≥ 22.23.4 和 npm。

![入口页](docs/screenshots/entry-1440.png)
![密码生成器](docs/screenshots/pg-1440.png)
![演唱会行程页](docs/screenshots/concert-tracker/ct-1440.png)

更多文档在 [docs/README.md](docs/README.md)。发现安全问题不要开公开 Issue，按 [SECURITY.md](SECURITY.md) 私下报。

MIT，见 [LICENSE](LICENSE)。
