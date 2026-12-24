import type { SliderInstance, TimeSliderInstance } from "@vidstack/react";
import { useEffect, useRef } from "react";

/**
 * Vidstack 1.15.7 writes slider values in English ("5 seconds out of …") on every change and has no
 * option to translate them. This puts the German text back. Attach the ref to the slider's root and
 * call this in a component that always renders the slider, or a remounted slider stays English.
 */
export function useValueText<Instance extends SliderInstance | TimeSliderInstance>(text: string) {
  const ref = useRef<Instance>(null);
  useEffect(() => {
    const slider = ref.current?.el;
    if (!slider) return undefined;
    const apply = () => {
      if (slider.getAttribute("aria-valuetext") !== text) {
        slider.setAttribute("aria-valuetext", text);
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(slider, { attributeFilter: ["aria-valuetext"] });
    return () => observer.disconnect();
  }, [text]);
  return ref;
}
