import type { User } from "../types/account";

const commonSections = [
  { id: "userInfo", label: "User Info" },
  { id: "orders", label: "Orders" },
  { id: "favorites", label: "Favorites" },
] as const;

export function accountSections(role?: User["role"]) {
  return [
    ...commonSections,
    role === "admin"
      ? { id: "manageComments", label: "Manage Comments" } as const
      : { id: "comments", label: "Your Comments" } as const,
  ];
}

export function accountSectionPath(section: string) {
  return `/dashboard?section=${section}`;
}
