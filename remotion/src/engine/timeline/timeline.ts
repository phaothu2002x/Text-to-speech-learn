import type { Scene } from "../schema/project";

/**
 * Tính vị trí các cảnh trên timeline. Toàn bộ là hàm thuần, đơn vị frame.
 * Transition làm hai cảnh liền kề CHỒNG lên nhau nên tổng thời lượng bị trừ đi.
 */

export class TimelineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimelineError";
  }
}

export type SceneTiming = {
  id: string;
  /** Frame bắt đầu của cảnh trên timeline tổng. */
  from: number;
  /** Thời lượng cảnh (frame). */
  duration: number;
  /** Số frame chồng với cảnh kế tiếp (0 nếu không có transition). */
  overlapWithNext: number;
};

export type Timeline = {
  scenes: SceneTiming[];
  totalFrames: number;
};

/**
 * Thời lượng một cảnh.
 * - Có `duration`: dùng đúng giá trị đó, nhưng voice không được dài hơn (sẽ bị cắt).
 * - Chỉ có voice: độ dài voice làm tròn lên + padding.
 */
export const resolveSceneDuration = (
  scene: Pick<Scene, "id" | "duration" | "voice" | "padding">,
  voiceSeconds: number | undefined,
  fps: number,
): number => {
  const voiceFrames = voiceSeconds === undefined ? undefined : Math.ceil(voiceSeconds * fps);

  if (scene.duration !== undefined) {
    if (voiceFrames !== undefined && voiceFrames > scene.duration) {
      throw new TimelineError(
        `Cảnh "${scene.id}": voice dài ${voiceFrames} frame nhưng cảnh chỉ ${scene.duration} frame (voice sẽ bị cắt)`,
      );
    }
    return scene.duration;
  }
  if (voiceFrames === undefined) {
    throw new TimelineError(`Cảnh "${scene.id}" không có duration cũng không có voice`);
  }
  return voiceFrames + scene.padding;
};

export type TimelineInput = {
  id: string;
  duration: number;
  /** Số frame chồng với cảnh kế tiếp. */
  transition?: number;
};

export const computeTimeline = (inputs: TimelineInput[]): Timeline => {
  if (inputs.length === 0) throw new TimelineError("Timeline không có cảnh nào");

  const scenes: SceneTiming[] = [];
  let cursor = 0;

  inputs.forEach((input, i) => {
    if (!Number.isInteger(input.duration) || input.duration <= 0) {
      throw new TimelineError(`Cảnh "${input.id}": thời lượng phải là số frame nguyên dương`);
    }
    const isLast = i === inputs.length - 1;
    const overlap = isLast ? 0 : (input.transition ?? 0);
    const next = inputs[i + 1];
    const prev = inputs[i - 1];

    if (overlap > 0 && next) {
      if (overlap >= input.duration || overlap >= next.duration) {
        throw new TimelineError(
          `Transition giữa "${input.id}" và "${next.id}" (${overlap} frame) phải ngắn hơn cả hai cảnh`,
        );
      }
    }
    // Một cảnh nằm giữa hai transition cần đủ dài để chứa cả vào lẫn ra.
    const overlapIn = i > 0 ? (prev?.transition ?? 0) : 0;
    if (overlapIn + overlap >= input.duration) {
      throw new TimelineError(
        `Cảnh "${input.id}" (${input.duration} frame) quá ngắn so với transition vào (${overlapIn}) và ra (${overlap})`,
      );
    }

    scenes.push({ id: input.id, from: cursor, duration: input.duration, overlapWithNext: overlap });
    cursor += input.duration - overlap;
  });

  const last = scenes[scenes.length - 1]!;
  return { scenes, totalFrames: last.from + last.duration };
};
