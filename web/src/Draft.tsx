import type { ReactNode } from "react";
import { showDrafts } from "./lib/view";

/** Draft text is shown only in the preview build. */
export default function Draft({ status, children }: { status: "approved" | "draft"; children: ReactNode }) {
  if (status === "approved") return <>{children}</>;
  if (!showDrafts) return <p><em>Under review</em></p>;
  return (
    <>
      <p><strong>Draft</strong></p>
      {children}
    </>
  );
}
