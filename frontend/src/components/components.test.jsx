import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Feature from "./Feature";
import QueryBoundary from "./QueryBoundary";
import Stat from "./Stat";

const render = (element) => renderToStaticMarkup(element);
const query = (overrides) => ({ isPending: false, isError: false, refetch: () => {}, ...overrides });

describe("QueryBoundary", () => {
  it("shows a loading message while any query is pending", () => {
    const html = render(<QueryBoundary queries={[query({}), query({ isPending: true })]}>PAGE</QueryBoundary>);
    expect(html).toContain("Loading...");
    expect(html).not.toContain("PAGE");
  });

  it("shows the server's message and a retry button when a query fails", () => {
    const error = { response: { data: { detail: "Vendor profile not found" } } };
    const html = render(<QueryBoundary queries={[query({ isError: true, error })]}>PAGE</QueryBoundary>);
    expect(html).toContain("Vendor profile not found");
    expect(html).toContain("Try again");
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("PAGE");
  });

  it("shows the page once every query has data", () => {
    expect(render(<QueryBoundary queries={[query({}), query({})]}>PAGE</QueryBoundary>)).toBe("PAGE");
  });
});

describe("Stat and Feature", () => {
  it("Stat renders the value, title and a hidden icon", () => {
    const html = render(<Stat title="Currently live" value={2} icon="◎" />);
    expect(html).toContain("<strong>2</strong>");
    expect(html).toContain("<span>Currently live</span>");
    expect(html).toMatch(/class="stat-icon"[^>]*aria-hidden="true"/);
  });

  it("Feature renders its text and the Explore arrow", () => {
    const html = render(<Feature icon="▤" title="Inventory" text="Add products." onClick={() => {}} />);
    expect(html).toContain("<h3>Inventory</h3>");
    expect(html).toContain("Add products.");
    expect(html).toContain("Explore →");
  });
});
