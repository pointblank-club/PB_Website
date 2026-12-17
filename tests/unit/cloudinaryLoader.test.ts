import { describe, expect, it } from "vitest";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

const photo = "https://res.cloudinary.com/demo/image/upload/v1/members/a.jpg";

describe("cloudinaryLoader", () => {
  it("asks Cloudinary for the requested width", () => {
    expect(cloudinaryLoader({ src: photo, width: 640 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1/members/a.jpg",
    );
  });

  it("passes the quality through", () => {
    expect(cloudinaryLoader({ src: photo, width: 640, quality: 60 })).toContain(
      "q_60,",
    );
  });

  it("leaves other images alone", () => {
    expect(cloudinaryLoader({ src: "/logo.png", width: 640 })).toBe(
      "/logo.png",
    );
  });
});
