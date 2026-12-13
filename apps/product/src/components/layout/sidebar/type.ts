export type SidebarProps = {
  identifier: string;
  hasLighthouseAccess: boolean;
};

export type DesktopSidebarState = {
  isCollapsed: boolean;
  onToggleSidebar: () => void;
  showForGuests?: boolean;
};
