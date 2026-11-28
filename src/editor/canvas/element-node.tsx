"use client";

import type Konva from "konva";
import { Ellipse, Group, Line, Rect, Text } from "react-konva";
import type { Element } from "../model";
import { ImageNode } from "./image-node";

type Handlers = {
  onPointerDown?: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragStart?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragMove?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDblClick?: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
};

/**
 * Dibuja un elemento del modelo. Solo los elementos de primer nivel reciben
 * eventos y se arrastran; los hijos de un grupo se mueven con su grupo.
 */
export function ElementNode({
  el,
  draggable,
  handlers,
  editingId,
  selected,
  childHandlers,
}: {
  el: Element;
  draggable: boolean;
  handlers?: Handlers;
  editingId?: string | null;
  /** Ids seleccionados: un hijo de grupo seleccionado ("dentro del grupo") se puede arrastrar. */
  selected?: Set<string>;
  childHandlers?: Handlers;
}) {
  if (el.hidden) return null;
  const common = {
    id: el.id,
    name: "element",
    x: el.x,
    y: el.y,
    rotation: el.rotation,
    opacity: el.opacity,
    draggable: draggable && !el.locked,
    listening: !el.locked,
    onMouseDown: handlers?.onPointerDown,
    onTouchStart: handlers?.onPointerDown,
    onDragStart: handlers?.onDragStart,
    onDragMove: handlers?.onDragMove,
    onDragEnd: handlers?.onDragEnd,
    onDblClick: handlers?.onDblClick,
    onDblTap: handlers?.onDblClick,
  };

  switch (el.type) {
    case "rect":
      return (
        <Rect
          {...common}
          width={el.width}
          height={el.height}
          fill={el.fill}
          stroke={el.stroke === "transparent" ? undefined : el.stroke}
          strokeWidth={el.strokeWidth}
          cornerRadius={el.cornerRadius}
          strokeScaleEnabled={false}
        />
      );
    case "ellipse":
      return (
        <Ellipse
          {...common}
          radiusX={el.width / 2}
          radiusY={el.height / 2}
          // El origen es la esquina superior izquierda, igual que los demás elementos.
          offsetX={-el.width / 2}
          offsetY={-el.height / 2}
          fill={el.fill}
          stroke={el.stroke === "transparent" ? undefined : el.stroke}
          strokeWidth={el.strokeWidth}
          strokeScaleEnabled={false}
        />
      );
    case "line":
      return (
        <Line
          {...common}
          points={el.points}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
          dash={el.dash ? [el.strokeWidth * 2, el.strokeWidth * 1.5] : undefined}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={Math.max(16, el.strokeWidth)}
        />
      );
    case "text":
      return (
        <Text
          {...common}
          // Mientras se edita, el textarea ocupa su lugar.
          visible={editingId !== el.id}
          text={el.uppercase ? el.text.toLocaleUpperCase("es") : el.text}
          width={el.autoWidth ? undefined : el.width}
          wrap={el.autoWidth ? "none" : "word"}
          fontFamily={`"${el.fontFamily}"`}
          fontSize={el.fontSize}
          fontStyle={`${el.italic ? "italic " : ""}${el.fontWeight}`}
          textDecoration={el.underline ? "underline" : ""}
          fill={el.fill}
          align={el.align}
          lineHeight={el.lineHeight}
          letterSpacing={el.letterSpacing}
        />
      );
    case "image":
      return <ImageNode el={el} common={common} />;
    case "group":
      return (
        <Group {...common}>
          {el.children.map((c) => (
            <ElementNode
              key={c.id}
              el={c}
              draggable={draggable && !!selected?.has(c.id)}
              handlers={selected?.has(c.id) ? childHandlers : undefined}
              editingId={editingId}
              selected={selected}
              childHandlers={childHandlers}
            />
          ))}
        </Group>
      );
  }
}
