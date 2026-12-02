import type { Viewport } from 'next';
import '../components/ui/theme.css';
import '../components/ui/global.css';
import { StripSignedInParam } from '../components/strip-signed-in-param';
import { ToastProvider } from '../components/ui/toast';

export const metadata = { title: 'Task Dashboard' };

// Lets the browser paint the canvas and native controls in the system theme from the
// first byte, so the dark theme never flashes light.
export const viewport: Viewport = { colorScheme: 'light dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StripSignedInParam />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
