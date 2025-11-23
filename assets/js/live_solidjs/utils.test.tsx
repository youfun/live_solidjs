import { describe, it, expect, vi } from "vitest";
import { JSX } from "solid-js";
import { getComponentTree } from "./utils";
import type { LiveProps } from "./index.d.mts";

// Mock LiveSolidJSProvider
vi.mock("./context", () => ({
  LiveSolidJSProvider: (props: any) => {
    return props.children;
  },
}));

describe("getComponentTree", () => {
  it("should wrap component with LiveSolidJSProvider", () => {
    const MockComponent = (props: { message: string }) => {
      return <div>{props.message}</div>;
    };

    const props = { message: "Hello" };
    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };
    const children = () => <span>Children</span>;

    const tree = getComponentTree(MockComponent, props, hookMethods, children);

    expect(tree).toBeDefined();
  });

  it("should pass props to component", () => {
    let receivedProps: any;
    const MockComponent = (props: any) => {
      receivedProps = props;
      return <div />;
    };

    const props = { message: "Test", count: 42 };
    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };

    getComponentTree(MockComponent, props, hookMethods, []);

    expect(receivedProps).toMatchObject(props);
  });

  it("should pass children to component", () => {
    let receivedChildren: any;
    const MockComponent = (props: any) => {
      receivedChildren = props.children;
      return <div />;
    };

    const props = {};
    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };
    const children = () => <span>Children</span>;

    getComponentTree(MockComponent, props, hookMethods, children);

    expect(receivedChildren).toBeDefined();
  });

  it("should handle empty children array", () => {
    const MockComponent = (props: any) => {
      return <div>{props.children}</div>;
    };

    const props = {};
    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };

    const tree = getComponentTree(MockComponent, props, hookMethods, []);

    expect(tree).toBeDefined();
  });

  it("should work with different component types", () => {
    const SimpleComponent = () => <div>Simple</div>;
    const PropsComponent = (props: { value: number }) => <div>{props.value}</div>;
    const ChildrenComponent = (props: { children?: JSX.Element }) => (
      <div>{props.children}</div>
    );

    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };

    expect(getComponentTree(SimpleComponent, {}, hookMethods, [])).toBeDefined();
    expect(getComponentTree(PropsComponent, { value: 10 }, hookMethods, [])).toBeDefined();
    expect(getComponentTree(ChildrenComponent, {}, hookMethods, () => <span />)).toBeDefined();
  });

  it("should preserve hook methods", () => {
    const MockComponent = (props: any) => <div />;

    const hookMethods: LiveProps = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn(),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
    };

    // The tree should be created without errors
    const tree = getComponentTree(MockComponent, {}, hookMethods, []);
    expect(tree).toBeDefined();
  });
});
