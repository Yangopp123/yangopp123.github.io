import weatherLocation from './data/weather-location.json';

export const SITE_TITLE = 'Yang 的博客';
export const SITE_HOME_TITLE = 'Yang 的博客｜随笔、记录与议论文';
export const SITE_TAGLINE = '一本关于日常、思考与认真争论的个人杂志';
export const SITE_DESCRIPTION = 'Yang 的个人博客，收录随笔、记录与议论文。慢一点写，认真一点想，偶尔也聊聊天气与音乐。';
export const SITE_AUTHOR = 'Yang';
export const SITE_URL = 'https://yangoppai.live';
export const SITE_REPOSITORY = 'https://github.com/Yangopp123/yangopp123.github.io';
export const SITE_EDITION = 'Vol. 01 · 2026';

export const NAV_ITEMS = [
  { href: '/', label: '首页' },
  { href: '/posts/', label: '文章' },
  { href: '/about/', label: '关于' },
] as const;

/** 天气组件默认显示广州；修改 src/data/weather-location.json 后运行 npm run weather。 */
export const WEATHER_LOCATION = weatherLocation;
