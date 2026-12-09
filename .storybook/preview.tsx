import { COLOR_MODE_META } from '@pindakaasman/design-system';
import type { Preview } from '@storybook/nextjs-vite';
import { ThemeProvider } from '../src/providers/ThemeProvider';

const preview: Preview = {
  decorators: [
    // Light like the site, unless a story asks for `colorMode: 'dark'`
    // (embeds on dark hosts).
    (Story, { parameters }) => (
      <ThemeProvider>
        <meta
          name={COLOR_MODE_META}
          content={parameters.colorMode ?? 'light'}
        />
        <Story />
      </ThemeProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo',
    },
  },
};

export default preview;
