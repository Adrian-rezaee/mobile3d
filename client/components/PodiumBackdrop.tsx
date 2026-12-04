import { asset } from "@/lib/utils";
import { useEffect, useRef } from "react";

/** where the top surface of the podium sits inside each artwork (fractions of the image) */
export const PODIUM = {
  desktop: { src: asset("/images/podium-desktop.webp"), w: 2048, h: 768, x: 0.325, y: 0.732, width: 0.375 },
  mobile: { src: asset("/images/podium-mobile.webp"), w: 941, h: 1672, x: 0.497, y: 0.653, width: 0.678 },
};

/**
 * Background of the accessories section. The image is placed by hand (not `background-size: cover`)
 * so the podium always lands in the middle of the 3D column, where the AirPods are drawn.
 */
export default function PodiumBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = ref.current;
    const img = wrap?.querySelector("img");
    const section = wrap?.parentElement;
    const art = section?.querySelector<HTMLElement>(".accessory-art");
    if (!wrap || !img || !section || !art) return;
    const mq = window.matchMedia("(max-width: 860px)");
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

    const layout = () => {
      const mobile = mq.matches;
      const p = mobile ? PODIUM.mobile : PODIUM.desktop;
      if (img.getAttribute("src") !== p.src) img.src = p.src;
      // offset* ignores the reveal / scroll transforms, so the numbers stay stable while animating
      const boxW = mobile ? art.offsetWidth : section.clientWidth;
      const boxH = mobile ? art.offsetHeight : section.clientHeight;
      const boxTop = mobile ? art.offsetTop : 0;
      const cover = Math.max(boxW / p.w, boxH / p.h);
      // desktop: on squarer screens keep the whole podium beside the text instead of cropping it
      const scale = mobile ? cover : Math.min(cover, (boxW * 0.56) / (p.width * p.w));
      const w = p.w * scale;
      const h = p.h * scale;
      const centre = art.offsetLeft + art.offsetWidth / 2;
      const target = mobile ? centre : Math.max(centre, (p.width * w) / 2 + 24);
      const left = clamp(target - p.x * w, section.clientWidth - w, 0);
      const top = mobile ? boxTop + clamp(boxH * 0.74 - p.y * h, boxH - h, 0) : boxH - h;
      Object.assign(img.style, { width: `${w}px`, height: `${h}px`, left: `${left}px`, top: `${top}px` });
      wrap.classList.toggle("is-faded", mobile || h < boxH - 1);
    };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(section);
    ro.observe(art);
    mq.addEventListener("change", layout);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", layout);
    };
  }, []);

  return (
    <div ref={ref} className="podium-bg" aria-hidden="true">
      <img alt="" decoding="async" />
    </div>
  );
}
