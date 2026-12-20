/* 班费公示平台 · 配置常量（版本、主题、角色、上传与加载参数） */
	const APP_VERSION = 'v3.4.1';
const APP_DATE = '2026年12月20日';
const BOOT_TEXTS = [
  '正在连接云端数据库',
  '正在读取班级信息',
  '正在加载流水记录',
  '正在整理页面内容'
];
const THEMES = {
  orange: { name: '暖橙', main: '#C1633E', light: { main: '#C1633E', dark: '#A34F30', soft: '#F3E4DA' }, dark:  { main: '#D67A55', dark: '#B8633F', soft: '#3D2E26' } },
  teal:   { name: '青绿', main: '#4F8E7F', light: { main: '#4F8E7F', dark: '#3A6E62', soft: '#E3F0EC' }, dark:  { main: '#7BB3A3', dark: '#4C8B7B', soft: '#2A3B35' } },
  blue:   { name: '雾蓝', main: '#5C7C93', light: { main: '#5C7C93', dark: '#48617A', soft: '#EAF0F3' }, dark:  { main: '#7BA3B8', dark: '#5B8499', soft: '#24323D' } },
  purple: { name: '藕紫', main: '#8B7B9C', light: { main: '#8B7B9C', dark: '#6B5C7A', soft: '#F0EBF2' }, dark:  { main: '#B29BC3', dark: '#8A76A0', soft: '#2E2535' } },
  clay:   { name: '陶土', main: '#A8795A', light: { main: '#A8795A', dark: '#86603F', soft: '#F1E6DC' }, dark:  { main: '#C99177', dark: '#9C6E53', soft: '#3D2C20' } },
  ink:    { name: '墨绿', main: '#2E4038', light: { main: '#2E4038', dark: '#1F2E28', soft: '#E0EAE5' }, dark:  { main: '#7BA393', dark: '#4C7A6A', soft: '#1D2A24' } }
};
const RADIUS_MAP = { sm: '6px', md: '10px', lg: '14px' };
const RADIUS_SM_MAP = { sm: '4px', md: '6px', lg: '8px' };
const INVOICE_MAX_SIZE = 5 * 1024 * 1024;
const INVOICE_MAX_DIM = 1200;
const INVOICE_QUALITY = 0.72;
const LOADER_MIN_MS = 450;
const ROLE_ADMIN = '总管理员';
const ROLE_KEEPER = '生活委员';
