import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Swetha Hospitals Management System",
    short_name: "Swetha HIS",
    description:
      "Connected OP Reception, Laboratory Diagnostics, Pharmacy Billing, IP Wards, and Hospital Administration.",
    start_url: "/login",
    display: "standalone",
    orientation: "any",
    background_color: "#f6f8f8",
    theme_color: "#17504f",
    categories: ["medical", "health", "productivity"],
    icons: [
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
