// Used by the node.js worker for server-side rendering
import { getRender } from "live_solidjs/server";
import components from "../solidjs-components";

export const render = getRender(components);
