import { useLocation, useNavigate } from "@tanstack/react-router";
import { GlobeIcon } from "lucide-react";
import { memo } from "react";

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebarMobile,
} from "../components/ui/sidebar";
import { PINNED_LINK } from "./pinnedLink";

/** Kingham fork: a link that stays at the top of the sidebar and opens the pinned page as a browser. */
export const SidebarPinnedLink = memo(function SidebarPinnedLink() {
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const active = useLocation({ select: (location) => location.pathname === PINNED_LINK.path });

  return (
    <SidebarGroup className="shrink-0">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            isActive={active}
            onClick={() => {
              if (isMobile) setOpenMobile(false);
              void navigate({ to: PINNED_LINK.path });
            }}
          >
            <GlobeIcon />
            <span>{PINNED_LINK.label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
});
