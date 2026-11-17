import './globals.css';
import './slides.css';
import './dock.css';
import './file-picker.css';
import './pipeline.css';
import './numbering.css';

export const metadata = {
  title: 'LabXchange · AI Team Presentations',
};

// suppressHydrationWarning covers browser extensions that add attributes to <html>
// or <body> before React hydrates (a highlighter extension adding
// `data-weava-installed` was throwing a hydration error mid-presentation).
// It only silences attribute mismatches on these two elements — real mismatches
// inside the app are still reported.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body style={{ margin: 0 }} suppressHydrationWarning>{children}</body>
    </html>
  );
}
