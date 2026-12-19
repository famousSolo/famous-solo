"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { createSnowGlobe, type GlobeController, type GlobeItem } from "./snowglobe-engine";
import { toast } from "./Toast";

export type SnowGlobeHandle = Pick<GlobeController, "shake" | "add">;

/**
 * 스노우볼. sealed 면 선물 상자, 아니면 쪽지가 들어 있다.
 * 기울여서 보기 / 흔들기 버튼을 함께 보여준다 (showControls).
 */
export function SnowGlobe({
  items,
  sealed = false,
  label,
  onTap,
  showControls = true,
  hint,
  ref,
}: {
  items: GlobeItem[];
  sealed?: boolean;
  label?: string;
  onTap?: (item: GlobeItem, index: number) => void;
  showControls?: boolean;
  hint?: string;
  ref?: Ref<SnowGlobeHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeController | null>(null);
  const onTapRef = useRef(onTap);
  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);

  // 아이템 수가 바뀔 때만 다시 만든다 (새 글 도착은 add 로)
  const count = items.length;
  useEffect(() => {
    if (!host.current) return;
    globe.current = createSnowGlobe(host.current, items, {
      sealed,
      label,
      onTap: (it, i) => onTapRef.current?.(it, i),
    });
    return () => globe.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 개수·모양이 바뀔 때만 새로 그림
  }, [count, sealed, label]);

  useImperativeHandle(ref, () => ({
    shake: (p) => globe.current?.shake(p),
    add: (it) => globe.current?.add(it),
  }));

  async function tilt() {
    const r = await globe.current?.enableSensors();
    if (r === true) toast("📱 폰을 기울이거나 흔들어보세요");
    else if (r === "insecure")
      toast("기울이기는 https 주소에서만 돼요. 손가락으로 빠르게 쓸어서 흔들어보세요", 4000);
    else if (r === "denied") toast("센서 권한이 꺼져 있어요. 손가락으로 쓸어서 흔들어보세요", 4000);
    else toast("이 기기는 기울기 센서가 없어요. 손가락으로 쓸어서 흔들어보세요", 4000);
  }

  return (
    <div>
      <div ref={host} className="mt-1.5 mb-0.5 flex justify-center" />
      {showControls && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={tilt}
            className="rounded-full bg-white/10 px-3.5 py-2 text-[13px] font-bold active:bg-white/15"
          >
            📱 기울여서 보기
          </button>
          <button
            type="button"
            onClick={() => globe.current?.shake(1)}
            className="rounded-full bg-white/10 px-3.5 py-2 text-[13px] font-bold active:bg-white/15"
          >
            ❄️ 흔들기
          </button>
        </div>
      )}
      {hint && <p className="text-snow/50 mt-1.5 text-center text-[13px]">{hint}</p>}
    </div>
  );
}
