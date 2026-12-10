import { AppProviders } from "@/components/providers";
import "./app.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
