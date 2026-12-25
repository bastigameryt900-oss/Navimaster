import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "Proyectos" };

export default function Page() {
  return <App inicial={{ pantalla: "proyectos" }} />;
}
