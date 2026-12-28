export const appName = 'Hvelv Docs';
export const siteUrl = 'https://docs.hvelv.io';
export const appUrl = 'https://app.hvelv.io';
export const githubUrl = 'https://github.com/AshishViradiya153/hvelv-docs';
export const allowedProxyOrigins = [
  appUrl,
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000']),
];
