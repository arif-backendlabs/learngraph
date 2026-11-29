import { Header } from "@/components/header";

export const dynamic = "force-dynamic";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <><Header privateArea /><main id="main" className="shell learn">{children}</main></>;
}
