/** **What the pointer moved onto**, never what moved under it: a browser tells of a new element
 *  under a pointer at rest too, as the camera flies or zooms, and that is not pointing. Such a one
 *  is told of once the pointer next moves. */
export function on_pointed(el: HTMLElement, over: (e: PointerEvent) => void): () => void {
  let last: { x: number; y: number } | null = null;
  let owed = false;
  const enter = (e: PointerEvent) => {
    owed = !!last && last.x === e.clientX && last.y === e.clientY;
    if (!owed) over(e);
  };
  const move = (e: PointerEvent) => {
    const moved = !last || last.x !== e.clientX || last.y !== e.clientY;
    last = { x: e.clientX, y: e.clientY };
    if (owed && moved) { owed = false; over(e); }
  };
  el.addEventListener("pointerover", enter);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerdown", move);
  return () => {
    el.removeEventListener("pointerover", enter);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerdown", move);
  };
}
