/** Phần tính toán thuần của transition (test được, không cần React). */

export type MoveDirection = "left" | "right" | "up" | "down";

const SIDES = { left: "from-right", right: "from-left", up: "from-bottom", down: "from-top" } as const;

/** Cảnh mới DI CHUYỂN sang trái thì nó đi vào từ bên phải, v.v. */
export const fromSide = (direction: MoveDirection) => SIDES[direction];

const ZOOM_AMOUNT = 0.18;

export const zoomStyle = (
  side: "entering" | "exiting",
  progress: number,
): { opacity: number; transform: string } =>
  side === "entering"
    ? { opacity: progress, transform: `scale(${1 + ZOOM_AMOUNT * (1 - progress)})` }
    : { opacity: 1, transform: `scale(${1 + ZOOM_AMOUNT * progress})` };
