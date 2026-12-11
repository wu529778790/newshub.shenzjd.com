// https://nuxt.com/docs/api/configuration/nuxt-config
import { defineNuxtConfig } from "nuxt/config";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  // 兼容性日期
  compatibilityDate: "2025-07-15",

  // 开发工具（生产环境禁用）
  devtools: { enabled: process.env.NODE_ENV !== "production" },

  // 模块
  modules: [],

  // 全局样式（Tailwind v4 + DaisyUI 配置见 assets/css/main.css）
  css: ["~/assets/css/main.css"],

  // 页面路由
  pages: true,

  // 自建 Umami 统计（analytics.shenzjd.com）
  app: {
    head: {
      script: [
        {
          src: "https://analytics.shenzjd.com/script.js",
          defer: true,
          "data-website-id": "fe2a9a26-8202-459b-abb0-8b32bc815580",
          "data-domains": "newshub.shenzjd.com",
        },
      ],
    },
  },

  // TypeScript 配置
  typescript: {
    tsConfig: {
      compilerOptions: {
        strict: false,
      },
    },
    typeCheck: false,
  },

  // 构建配置
  build: {
    // 分析打包大小
    analyze: process.env.ANALYZE === "true",

    // 滚动到顶部
    transpile: [],
  },

  // Nitro 服务器配置
  nitro: {
    // 存储配置
    storage: {
      // 可选：Redis 配置（如果提供）
      redis: process.env.REDIS_URL ? {
        driver: "redis",
        url: process.env.REDIS_URL,
      } : undefined,

      // 本地文件缓存（仅在非 Vercel 环境启用）
      ...(process.env.VERCEL ? {} : {
        fs: {
          driver: "fs",
          base: "./data/cache",
        },
      }),
    },

    // 预设（自动检测，Vercel 环境使用 vercel 预设）
    // 注意：必须用 node-server 而非 node（node 是 node-listener 的别名，
    // 产物只导出 handler 不自动 listen，需要自定义启动脚本）。
    // node-server 产物自带 HTTP server + 静态资源服务（gzip/brotli 协商），
    // 直接 `node .output/server/index.mjs` 启动。
    preset: process.env.VERCEL ? "vercel" : (process.env.NITRO_PRESET || "node-server"),

    // Vercel 部署配置（仅在 vercel preset 下生效）
    vercel: {
      // 函数区域固定在香港：实测 x-vercel-id 显示边缘 hkg1 但函数默认回源美东
      // iad1，每次请求跨太平洋 RTT ~250ms。region 与边缘同区后延迟减半。
      // 注意：Node 函数（本项目）的 regions 需经 functions 字段传入
      // .vc-config.json；nitro.vercel.regions 仅对 Edge 函数生效。
      functions: {
        regions: ["hkg1"],
      },
    },

    // 压缩配置
    compressPublicAssets: true,
  },

  // 运行时配置
  runtimeConfig: {
    // 私有密钥（服务器端可用）
    apiSecret: process.env.API_SECRET,

    // 公共配置（客户端可用）
    public: {
      siteUrl: process.env.SITE_URL || "http://localhost:3000",
      siteName: "NewsHub - 热点聚合器",
      version: process.env.npm_package_version || "0.0.1",
    },
  },

  // 后端插件（Nitro 自动从 server/plugins 加载，无需在此配置）

  // 路径别名
  alias: {
    "#": resolve(__dirname, "./server"),
    "@shared": resolve(__dirname, "./shared"),
    "@composables": resolve(__dirname, "./composables"),
  },

  // 开发服务器配置
  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },

  // 性能优化
  experimental: {
    // 组件自动懒加载
    payloadExtraction: true,

    // 渲染策略
    renderJsonPayloads: true,

    // 响应式组件
    viewTransition: true,
  },

  // 优化打包
  vite: {
    plugins: [tailwindcss()],

    // 构建选项
    build: {
      // 代码分割
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            // 拆分大型依赖
            if (id.includes('node_modules/vue') || id.includes('node_modules/@vue')) {
              return 'vue-vendor';
            }
            if (
              id.includes('node_modules/dayjs')
              || id.includes('node_modules/cheerio')
              || id.includes('node_modules/fast-xml-parser')
            ) {
              return 'utils';
            }
          },
        },
      },
      // 目标浏览器
      target: "es2018",
    },

    // 开发服务器优化
    server: {
      fs: {
        allow: [".."],
      },
    },
  },

  // 缓存配置
  // 注意：当前已部署 Vercel（CDN 支持 /** 通配符与 s-maxage/SWR）；
  // 若回退到 EdgeOne（不支持 /** 通配）需在 EdgeOne 控制台配置缓存规则
  routeRules: {
    // 首页 SWR：CDN 缓存 60s，期间边缘直出、函数 0 调用（热点数据本身 TTL 10 分钟，缓存 60s 合理）
    "/": {
      swr: 60,
    },

    // API 响应缓存（sources 支持通配，覆盖 /api/v1/sources/{id} 等子路由）
    "/api/v1/sources": {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    },
    "/api/v1/sources/**": {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    },
    "/api/v1/health": {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    },
    "/api/v1/batch": {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    },
    "/api/latest": {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    },
    "/api/hot-list": {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
      },
    },
  },
});
