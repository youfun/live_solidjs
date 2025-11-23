import { describe, it, expect } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import { Link } from "./link";

describe("Link component", () => {
  describe("href navigation", () => {
    it("should render basic link with href", () => {
      render(() => <Link href="/test">Test Link</Link>);
      
      const link = screen.getByText("Test Link") as HTMLAnchorElement;
      expect(link).toBeInstanceOf(HTMLAnchorElement);
      expect(link.getAttribute("href")).toBe("/test");
    });

    it("should render link with default href when no props provided", () => {
      render(() => <Link>Default Link</Link>);
      
      const link = screen.getByText("Default Link") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("#");
    });

    it("should not add phx-link attributes for href navigation", () => {
      render(() => <Link href="/page">Regular Link</Link>);
      
      const link = screen.getByText("Regular Link") as HTMLAnchorElement;
      expect(link.getAttribute("data-phx-link")).toBeNull();
      expect(link.getAttribute("data-phx-link-state")).toBeNull();
    });
  });

  describe("patch navigation", () => {
    it("should render link with patch attribute", () => {
      render(() => <Link patch="/users/1">Patch Link</Link>);
      
      const link = screen.getByText("Patch Link") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("/users/1");
      expect(link.getAttribute("data-phx-link")).toBe("patch");
    });

    it("should default to push state for patch", () => {
      render(() => <Link patch="/users/1">Patch Link</Link>);
      
      const link = screen.getByText("Patch Link") as HTMLAnchorElement;
      expect(link.getAttribute("data-phx-link-state")).toBe("push");
    });

    it("should use replace state when replace is true", () => {
      render(() => <Link patch="/users/1" replace={true}>Patch Replace</Link>);
      
      const link = screen.getByText("Patch Replace") as HTMLAnchorElement;
      expect(link.getAttribute("data-phx-link-state")).toBe("replace");
    });
  });

  describe("navigate navigation", () => {
    it("should render link with navigate attribute", () => {
      render(() => <Link navigate="/dashboard">Navigate Link</Link>);
      
      const link = screen.getByText("Navigate Link") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("/dashboard");
      expect(link.getAttribute("data-phx-link")).toBe("redirect");
    });

    it("should default to push state for navigate", () => {
      render(() => <Link navigate="/dashboard">Navigate Link</Link>);
      
      const link = screen.getByText("Navigate Link") as HTMLAnchorElement;
      expect(link.getAttribute("data-phx-link-state")).toBe("push");
    });

    it("should use replace state when replace is true", () => {
      render(() => <Link navigate="/dashboard" replace={true}>Navigate Replace</Link>);
      
      const link = screen.getByText("Navigate Replace") as HTMLAnchorElement;
      expect(link.getAttribute("data-phx-link-state")).toBe("replace");
    });
  });

  describe("priority handling", () => {
    it("should prioritize navigate over patch", () => {
      render(() => <Link navigate="/nav" patch="/patch">Priority Link</Link>);
      
      const link = screen.getByText("Priority Link") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("/nav");
      expect(link.getAttribute("data-phx-link")).toBe("redirect");
    });

    it("should use patch when navigate is not provided", () => {
      render(() => <Link patch="/patch">Patch Only</Link>);
      
      const link = screen.getByText("Patch Only") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("/patch");
      expect(link.getAttribute("data-phx-link")).toBe("patch");
    });
  });

  describe("additional attributes", () => {
    it("should pass through additional HTML attributes", () => {
      render(() => (
        <Link href="/test" class="custom-class" data-test="value">
          Attributed Link
        </Link>
      ));
      
      const link = screen.getByText("Attributed Link") as HTMLAnchorElement;
      expect(link.className).toBe("custom-class");
      expect(link.getAttribute("data-test")).toBe("value");
    });

    it("should support id attribute", () => {
      render(() => <Link href="/test" id="test-link">ID Link</Link>);
      
      const link = screen.getByText("ID Link") as HTMLAnchorElement;
      expect(link.id).toBe("test-link");
    });

    it("should support target attribute", () => {
      render(() => <Link href="/test" target="_blank">External Link</Link>);
      
      const link = screen.getByText("External Link") as HTMLAnchorElement;
      expect(link.getAttribute("target")).toBe("_blank");
    });
  });

  describe("children handling", () => {
    it("should render text children", () => {
      render(() => <Link href="/test">Text Content</Link>);
      
      expect(screen.getByText("Text Content")).toBeDefined();
    });

    it("should render element children", () => {
      render(() => (
        <Link href="/test">
          <span data-testid="child">Child Element</span>
        </Link>
      ));
      
      expect(screen.getByTestId("child")).toBeDefined();
    });

    it("should render multiple children", () => {
      render(() => (
        <Link href="/test">
          <span>Part 1</span>
          <span>Part 2</span>
        </Link>
      ));
      
      expect(screen.getByText("Part 1")).toBeDefined();
      expect(screen.getByText("Part 2")).toBeDefined();
    });
  });

  describe("edge cases", () => {
    it("should handle null href", () => {
      render(() => <Link href={null as any}>Null Href</Link>);
      
      const link = screen.getByText("Null Href") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("#");
    });

    it("should handle undefined patch", () => {
      render(() => <Link patch={undefined}>Undefined Patch</Link>);
      
      const link = screen.getByText("Undefined Patch") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("#");
    });

    it("should handle empty string navigate", () => {
      render(() => <Link navigate="">Empty Navigate</Link>);
      
      const link = screen.getByText("Empty Navigate") as HTMLAnchorElement;
      expect(link.getAttribute("href")).toBe("#");
    });
  });
});
