import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/about-the-trainer", "/philosophy", "/get-started"].map((path) => ({
    url: `https://truenorthk9va.com${path}`,
  }));
}
