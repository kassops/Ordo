import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './index.css';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { theme } from './theme';
import { I18nProvider } from './i18n';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <MantineProvider theme={theme} defaultColorScheme="dark">
    <I18nProvider>
      <Notifications position="top-right" />
      <App />
    </I18nProvider>
  </MantineProvider>
);
