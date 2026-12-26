import { useEffect, useEffectEvent, useRef } from "react";
import { useTheme } from "@/lib/theme";
import { YardScene, type YardWagon } from "./YardScene";

type YardCanvasProps = {
  wagons: YardWagon[];
  interactive?: boolean;
  highlightedId?: string | null;
  onHover?: (id: string | null, x: number, y: number) => void;
  onSelect?: (id: string) => void;
  onUnsupported?: () => void;
};

/**
 * Imported lazily, because it brings in three.js. The canvas is hidden from
 * screen readers: callers offer the same content as text or buttons.
 */
export default function YardCanvas({
  wagons,
  interactive = false,
  highlightedId = null,
  onHover,
  onSelect,
  onUnsupported,
}: YardCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<YardScene | null>(null);
  const { theme } = useTheme();

  const handleHover = useEffectEvent(
    (id: string | null, x: number, y: number) => onHover?.(id, x, y),
  );
  const handleSelect = useEffectEvent((id: string) => onSelect?.(id));
  const handleUnsupported = useEffectEvent(() => onUnsupported?.());

  useEffect(() => {
    if (!containerRef.current) return;
    try {
      sceneRef.current = new YardScene(containerRef.current, {
        interactive,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onHover: (id, x, y) => handleHover(id, x, y),
        onSelect: (id) => handleSelect(id),
      });
    } catch {
      // No WebGL: the page around the canvas still has all information.
      handleUnsupported();
      return;
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [interactive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new theme changes the CSS variables that the scene reads
  useEffect(() => {
    sceneRef.current?.refreshColors();
    sceneRef.current?.setWagons(wagons);
  }, [wagons, theme, interactive]);

  useEffect(() => {
    sceneRef.current?.highlight(highlightedId);
  }, [highlightedId]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
