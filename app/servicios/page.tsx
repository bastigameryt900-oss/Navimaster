import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "Servicios y precios" };

export default function Page() {
  return <App inicial={{ pantalla: "servicios" }} />;
}
