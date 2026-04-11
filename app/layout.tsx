import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDFSign — Free Document Editor & Signer",
  description: "Sign, edit, and annotate PDFs entirely in your browser. No uploads, no accounts, no cost. Your files never leave your device.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full m-0 p-0">
        <div className="mobile-warning">
          <div className="w95-raised" style={{ padding: 24, maxWidth: 400 }}>
            <div style={{ fontSize: 14, fontWeight: 'bold', marginBottom: 8 }}>📄 PDFSign</div>
            <div style={{ fontSize: 12 }}>
              PDFSign works best on desktop screens (900px or wider).
              Please open this page on a larger device for the best experience.
            </div>
          </div>
        </div>
        <div className="desktop-only" style={{ height: '100%' }}>{children}</div>
      </body>
    </html>
  );
}
