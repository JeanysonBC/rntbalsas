import { RouterProvider } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";

import { getRouter } from "./router";

createRoot(document.getElementById("root")!).render(<RouterProvider router={getRouter()} />);
