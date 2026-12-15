import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Inventory from "./Inventory";
import Notifications from "./Notifications";
import Overview from "./Overview";
import RequestStop from "./RequestStop";

// On the first render nothing has loaded yet. These pages must show "Loading..." instead of crashing.
const renderFirstPaint = (page) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  );

describe("pages before their data has loaded", () => {
  it.each([
    ["Overview", <Overview key="o" />],
    ["Inventory", <Inventory key="i" />],
    ["Request Stop", <RequestStop key="r" />],
    ["Notifications", <Notifications key="n" />],
  ])("%s shows a loading message", (_name, page) => {
    expect(renderFirstPaint(page)).toContain("Loading...");
  });
});
