import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saraini Digital Library",
    short_name: "Saraini",
    description:
      "Village Digital Library in Hindi, Awadhi, Hinglish & English with Audio TTS",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ef",
    theme_color: "#c2410c",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
