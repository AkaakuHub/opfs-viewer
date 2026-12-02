import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: ({ browser }) => ({
    name: 'OPFS Viewer',
    description: 'Browse the inspected page’s origin private file system.',
    ...(browser === 'firefox' ? {
      browser_specific_settings: {
        gecko: {
          id: '@opfs-viewer.akaakuhub',
          data_collection_permissions: { required: ['none'] },
        },
      },
    } : {}),
    ...(browser === 'safari' ? { permissions: ['devtools', 'activeTab', 'scripting'] } : {}),
  }),
  vite: () => ({ build: { target: 'esnext' } }),
});
