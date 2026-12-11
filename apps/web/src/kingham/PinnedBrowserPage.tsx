import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClipboardPasteIcon,
  ExternalLinkIcon,
  RotateCwIcon,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { usePreviewWebviewConfig } from "../browser/previewWebviewConfigState";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { SidebarInset } from "../components/ui/sidebar";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { isElectron } from "../env";
import { workspaceAreaProps } from "../lib/workspaceFocus";
import { readLocalApi } from "../localApi";
import { primaryEnvironmentIdAtom } from "../state/primaryEnvironment";
import { PINNED_LINK } from "./pinnedLink";

interface PinnedWebview extends HTMLElement {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  loadURL: (url: string) => Promise<void>;
}

function parseWebUrl(text: string): string | null {
  try {
    const url = new URL(text.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Kingham fork: the pinned page, filling the whole area beside the sidebar. */
export function PinnedBrowserPage() {
  const gt = useGT();
  const environmentId = useAtomValue(primaryEnvironmentIdAtom);
  const webviewRef = useRef<PinnedWebview | null>(null);
  // Sign-in emails open in the system browser, so a copied link can be loaded here instead.
  const [linkInputOpen, setLinkInputOpen] = useState(false);

  const loadLink = (text: string) => {
    const url = parseWebUrl(text);
    if (!url) return false;
    void webviewRef.current?.loadURL(url).catch(() => undefined);
    setLinkInputOpen(false);
    return true;
  };

  const pasteLink = async () => {
    const text = await navigator.clipboard.readText().catch(() => "");
    if (!loadLink(text)) setLinkInputOpen(true);
  };

  const openExternally = () => {
    const api = readLocalApi();
    if (api) void api.shell.openExternal(PINNED_LINK.url);
    else window.open(PINNED_LINK.url, "_blank", "noopener");
  };

  return (
    <SidebarInset
      {...workspaceAreaProps("pinned-browser", 1)}
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron} className="border-b">
          {isElectron ? (
            <div className="flex items-center gap-0.5 [-webkit-app-region:no-drag]">
              <HeaderButton label={gt`Go back`} onClick={() => webviewRef.current?.goBack()}>
                <ArrowLeftIcon className="size-3.5" />
              </HeaderButton>
              <HeaderButton label={gt`Go forward`} onClick={() => webviewRef.current?.goForward()}>
                <ArrowRightIcon className="size-3.5" />
              </HeaderButton>
              <HeaderButton label={gt`Reload`} onClick={() => webviewRef.current?.reload()}>
                <RotateCwIcon className="size-3.5" />
              </HeaderButton>
            </div>
          ) : null}
          {linkInputOpen ? (
            <form
              className="min-w-0 flex-1 [-webkit-app-region:no-drag]"
              onSubmit={(event) => {
                event.preventDefault();
                const input = event.currentTarget.elements.namedItem("link");
                if (input instanceof HTMLInputElement) loadLink(input.value);
              }}
            >
              <Input
                name="link"
                size="compact"
                autoFocus
                className="max-w-xl"
                placeholder={gt`Paste a link, such as the sign-in link from your email`}
                aria-label={gt`Link to open`}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setLinkInputOpen(false);
                }}
                onBlur={() => setLinkInputOpen(false)}
              />
            </form>
          ) : (
            <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{PINNED_LINK.label}</h1>
          )}
          <div className="flex items-center gap-0.5 [-webkit-app-region:no-drag]">
            {isElectron ? (
              <HeaderButton label={gt`Open copied link here`} onClick={() => void pasteLink()}>
                <ClipboardPasteIcon className="size-3.5" />
              </HeaderButton>
            ) : null}
            <HeaderButton label={gt`Open in system browser`} onClick={openExternally}>
              <ExternalLinkIcon className="size-3.5" />
            </HeaderButton>
          </div>
        </WorkspacePageHeader>
        <div className="relative min-h-0 flex-1">
          {isElectron && environmentId ? (
            <PinnedWebviewElement environmentId={environmentId} webviewRef={webviewRef} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
              <Button variant="outline" onClick={openExternally}>
                <ExternalLinkIcon />
                <T>Open in a new tab</T>
              </Button>
            </div>
          )}
        </div>
      </div>
    </SidebarInset>
  );
}

function PinnedWebviewElement({
  environmentId,
  webviewRef,
}: {
  environmentId: EnvironmentId;
  webviewRef: React.RefObject<PinnedWebview | null>;
}) {
  // The desktop app only lets a webview attach with one of its own browser partitions,
  // so this borrows the default browser profile: sign-ins persist with the built-in browser's.
  const config = usePreviewWebviewConfig(environmentId);
  if (!config) return null;
  return (
    <webview
      ref={(node) => {
        webviewRef.current = node as unknown as PinnedWebview | null;
      }}
      src={PINNED_LINK.url}
      partition={config.partition}
      webpreferences={config.webPreferences}
      {...(config.preloadUrl ? { preload: config.preloadUrl } : {})}
      className="absolute inset-0 flex bg-white"
    />
  );
}

function HeaderButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <SharedTooltipTrigger
      render={<Button aria-label={label} onClick={onClick} size="icon-sm" variant="ghost" />}
      label={label}
      side="bottom"
    >
      {children}
    </SharedTooltipTrigger>
  );
}
