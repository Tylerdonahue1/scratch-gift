import { ImageResponse } from "next/og";

export const alt = "A sealed scratch gift";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function GiftImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #FF5A36, #FFC27A 40%, #F5EEE3 62%, #16131C)",
        }}
      />
    ),
    size,
  );
}
