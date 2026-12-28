import { queryOptions } from "@tanstack/react-query";

import { getMenuItems } from "./menu.functions";

export const menuItemsQueryOptions = queryOptions({
  queryKey: ["menu-items"],
  queryFn: () => getMenuItems(),
});
