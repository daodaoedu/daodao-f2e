export type SidebarProps = {
  identifier: string;
  lighthouseHref: string | null;
};

export type DesktopSidebarState = {
  isCollapsed: boolean;
  onToggleSidebar: () => void;
  showForGuests?: boolean;
};
