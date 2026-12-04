import type { Metadata } from "next";
import { Bitter, Manrope } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { businessJsonLd, siteDescription } from "@/lib/jsonLd";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const bitter = Bitter({
  variable: "--font-bitter",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
});

const luksDeco = localFont({
  src: [
    { path: "./fonts/luksdeco-regular.otf", weight: "400" },
    { path: "./fonts/luksdeco-bold.otf", weight: "700" },
  ],
  variable: "--font-luksdeco",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://truenorthk9va.com"),
  title: "True North K9 | Dog Training in Fredericksburg, VA",
  description: siteDescription,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = businessJsonLd();

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${bitter.variable} ${luksDeco.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream-50 text-navy-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
