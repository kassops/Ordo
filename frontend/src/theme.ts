import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'blue',
  defaultRadius: 'md',
  fontFamily:
    'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontFamilyMonospace: 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace',
  headings: {
    fontWeight: '650',
  },
  colors: {
    blue: [
      '#eff6ff',
      '#dbeafe',
      '#bfdbfe',
      '#93c5fd',
      '#60a5fa',
      '#3b82f6',
      '#2563eb',
      '#1d4ed8',
      '#1e40af',
      '#1e3a8a',
    ],
  },
  components: {
    Paper: {
      styles: { root: { borderColor: 'var(--tf-border)' } },
    },
    NavLink: {
      styles: {
        root: {
          borderRadius: 'var(--mantine-radius-sm)',
          fontWeight: 500,
          '&[data-active]': {
            fontWeight: 600,
            boxShadow: 'inset 3px 0 0 var(--mantine-color-blue-6)',
          },
        },
      },
    },
  },
});
