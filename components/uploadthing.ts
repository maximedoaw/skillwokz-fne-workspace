import { generateReactHelpers } from "@uploadthing/react";

import type { FneUploadRouter } from "@/app/api/uploadthing/core";

export const { useUploadThing } =
  generateReactHelpers<FneUploadRouter>();
