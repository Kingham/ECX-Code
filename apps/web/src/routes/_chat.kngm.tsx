import { createFileRoute } from "@tanstack/react-router";

import { PinnedBrowserPage } from "../kingham/PinnedBrowserPage";

export const Route = createFileRoute("/_chat/kngm")({
  component: PinnedBrowserPage,
});
