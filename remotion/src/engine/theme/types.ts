/** Một file font cần nạp để theme hiển thị đúng trên mọi máy. */
export type FontFaceSpec = {
  family: string;
  weight: number;
  /** URL của file font (lấy bằng cách import file .ttf/.woff2 trong repo). */
  src: string;
};

/** Một Theme gom toàn bộ thông số hình ảnh; engine và scene không được hardcode màu/font. */
export type Theme = {
  name: string;
  colors: {
    primary: string;
    accent: string;
    secondary: string;
    /** Lỗi / cảnh báo (dấu X). */
    danger: string;
  };
  /** Nền theo biến thể của cảnh. `text` là màu chữ đọc được trên nền đó. */
  backgrounds: Record<
    "dark" | "light",
    {
      css: string;
      /** Màu đặc đại diện cho nền (để che nét phía sau). */
      base: string;
      text: string;
      mutedText: string;
      /** Nền và viền thẻ. */
      surface: string;
      border: string;
    }
  >;
  fonts: { heading: string; body: string };
  fontWeights: { heading: number; body: number };
  /** Font đóng gói cùng repo, được nạp tự động khi theme được dùng (xem fonts.ts). */
  fontFaces: FontFaceSpec[];
};
