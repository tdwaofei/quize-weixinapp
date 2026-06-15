/**
 * 小程序运行时配置
 * ================================================================
 * API_BASE_URL: 后端 API 服务器根地址（与 Web 端共用同一后端）
 *
 * 开发环境（dev）：指向本地调试服务器
 * 生产环境（prod）：指向线上服务器
 *
 * 提示：修改本文件后需要重新编译小程序（Taro build）
 * 也可以通过设置环境变量 TARO_APP_API_BASE_URL 在构建时覆盖
 * ================================================================
 */

// 判断当前是开发环境还是生产环境（process.env.NODE_ENV 由 Taro 在编译期替换）
const IS_DEV = process.env.NODE_ENV !== 'production';

// 默认 API 地址（编译期常量，可以被环境变量 TARO_APP_API_BASE_URL 覆盖）
// 环境变量的替换通过 config/index.ts 的 defineConstants 完成
const DEFAULT_DEV_API_BASE_URL = 'http://localhost:5000';
const DEFAULT_PROD_API_BASE_URL = 'https://quize.ejfluck.cloud';

// 最终生效的 API 地址
export const API_BASE_URL: string =
  process.env.TARO_APP_API_BASE_URL ||
  (IS_DEV ? DEFAULT_DEV_API_BASE_URL : DEFAULT_PROD_API_BASE_URL);

export const IS_DEVELOPMENT = IS_DEV;

export default {
  API_BASE_URL,
  IS_DEVELOPMENT
};
