"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { useDeferredDocumentUploads } from "@/components/espace/deferred-document-upload-provider";

type DiagnosticTransitionLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href" | "onClick"
> & {
  href: string;
};

export function DiagnosticTransitionLink({
  href,
  ...props
}: DiagnosticTransitionLinkProps) {
  const { commitAndNavigate, isCommitting } = useDeferredDocumentUploads();

  return (
    <Link
      href={href}
      {...props}
      aria-disabled={isCommitting}
      onClick={(event) => {
        event.preventDefault();
        if (!isCommitting) {
          void commitAndNavigate(href);
        }
      }}
    />
  );
}
