import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Daily Idiom',
    short_name: 'Daily Idiom',
    description:
      'Learn one English idiom every day through a calm, editorial digital journal.',
    permissions: ['storage'],
    host_permissions: ['https://*.supabase.co/*'],
    browser_specific_settings: {
      gecko: {
        id: 'daily-idiom@extension.local',
        strict_min_version: '109.0',
      },
    },
  },
});
