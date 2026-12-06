export const SITE_CONFIG = {
  brandName: 'Kairo',
  officialBrand: 'Kairo AI',
  tagline: 'Your Screen AI Assistant',
  supportEmail: 'team.kairo.app@gmail.com',
  xHandle: '@GetKairoAI',
  xUrl: 'https://x.com/GetKairoAI',
  websiteUrl: 'https://kairo-nine-xi.vercel.app',
  productName: 'Kairo Lifetime License',
  productDescription: 'Lifetime license for the Kairo Windows desktop AI assistant.',
  productPrice: '$9.99',
  productCurrency: 'USD',
  appVersion: '1.0.0',
  installerFilename: 'Kairo-Windows-Installer.zip',
  installerUrl: import.meta.env.VITE_INSTALLER_URL || '',
  deviceActivationPolicy:
    'Device activation limits are configurable per license configuration and managed through your Polar license key.',
  lastUpdated: 'December 6, 2026',
} as const;
