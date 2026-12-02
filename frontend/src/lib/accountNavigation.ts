export const accountSections = [
  { id: "userInfo", label: "User Info" },
  { id: "orders", label: "Orders" },
  { id: "favorites", label: "Favorites" },
] as const;

export function accountSectionPath(section: string) {
  return `/dashboard?section=${section}`;
}
