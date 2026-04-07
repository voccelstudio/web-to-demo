import { DM_Mono } from "next/font/google";

const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"] });

export const metadata = {
  title: "Demo Video Generator",
  description: "URL to MP4 demo video for WhatsApp, Instagram and TikTok",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={mono.className} style={{ margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
