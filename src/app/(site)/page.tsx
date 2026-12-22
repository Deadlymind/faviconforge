import type { Metadata } from "next";
import { Home } from "@/components/home/home";
import "@/styles/board.css";
import "@/styles/places.css";
import "@/styles/home.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return <Home />;
}
