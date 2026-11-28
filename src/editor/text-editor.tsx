"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { findElement, pagePlacement, removeElements, type TextEl } from "./model";
import { useEditor, useEditorStoreApi } from "./store";

/**
 * Edición de texto en el lugar: un <textarea> con la misma fuente, tamaño y
 * rotación encima del nodo de Konva (que se oculta mientras se edita).
 * Esc, ⌘/Ctrl+Enter o clic fuera confirman. Si queda vacío, el texto se borra.
 */
export function TextEditor() {
  const editingId = useEditor((s) => s.editingTextId);
  // Un editor nuevo por cada texto: el valor inicial sale del modelo.
  return editingId ? <TextEditorField key={editingId} id={editingId} /> : null;
}

function TextEditorField({ id }: { id: string }) {
  const store = useEditorStoreApi();
  const el = useEditor((s) => findElement(s.doc.elements, id)) as TextEl | undefined;
  const view = useEditor((s) => s.view);
  // Si el texto está dentro de un grupo, su posición y giro en la página salen de sus grupos.
  // (Se deriva con useMemo: un selector que crea un objeto nuevo en cada lectura causa un ciclo.)
  const elements = useEditor((s) => s.doc.elements);
  const place = useMemo(() => pagePlacement(elements, id), [elements, id]);
  const ref = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(() => (findElement(store.getState().doc.elements, id) as TextEl | undefined)?.text ?? "");

  // Al empezar a editar, enfoca y selecciona todo.
  useEffect(() => {
    const ta = ref.current;
    ta?.focus();
    ta?.select();
  }, []);

  // Ajusta el alto (y el ancho si es automático) al contenido.
  useLayoutEffect(() => {
    const ta = ref.current;
    if (!ta || !el) return;
    ta.style.height = "0px";
    ta.style.height = `${ta.scrollHeight}px`;
    if (el.autoWidth) {
      ta.style.width = "0px";
      ta.style.width = `${ta.scrollWidth + 2}px`;
    }
  }, [value, el, view.scale]);

  if (!el || el.type !== "text" || !place) return null;

  const commit = () => {
    const s = store.getState();
    const text = value.replace(/\s+$/, "");
    if (!text.trim()) {
      s.apply((doc) => ({ ...doc, elements: removeElements(doc.elements, new Set([el.id])) }));
      s.select([]);
    } else if (text !== el.text) {
      s.updateElements([el.id], () => ({ text }));
    }
    s.setEditingText(null);
  };

  const scale = view.scale;
  return (
    <textarea
      ref={ref}
      value={value}
      aria-label="Editar texto"
      spellCheck={false}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
          e.preventDefault();
          ref.current?.blur();
        }
      }}
      className="absolute z-20 m-0 resize-none overflow-hidden border-0 bg-transparent p-0 outline outline-2 outline-offset-2 outline-blue/70"
      style={{
        left: view.x + place.x * scale,
        top: view.y + place.y * scale,
        transform: `rotate(${place.rotation}deg)`,
        transformOrigin: "top left",
        width: el.autoWidth ? undefined : el.width * scale,
        fontFamily: `"${el.fontFamily}"`,
        fontSize: el.fontSize * scale,
        fontWeight: el.fontWeight,
        fontStyle: el.italic ? "italic" : "normal",
        textDecoration: el.underline ? "underline" : "none",
        lineHeight: el.lineHeight,
        letterSpacing: el.letterSpacing * scale,
        color: el.fill,
        opacity: el.opacity,
        textAlign: el.align,
        textTransform: el.uppercase ? "uppercase" : "none",
        whiteSpace: el.autoWidth ? "pre" : "pre-wrap",
        overflowWrap: "break-word",
        caretColor: "#5c8afd",
      }}
    />
  );
}
