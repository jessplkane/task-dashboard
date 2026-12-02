import './theme.css';
import { StripSignedInParam } from '../components/strip-signed-in-param';

export const metadata = { title: 'Task Dashboard' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StripSignedInParam />
        {children}
      </body>
    </html>
  );
}
