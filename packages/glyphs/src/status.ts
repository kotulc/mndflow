/** **Statuses** (docs/colormaps.md *Status*): where a thing stands, each a name and the icon it
 *  wears in a card's head row, in ink. A colormap rule gives one; a deck node carries its name. */


/** Each status, by name, and its icon. */
export const STATUS_ICON = {
  done: "status_done", active: "status_active", blocked: "status_blocked",
  planned: "status_planned",
} as const;

export type Status = keyof typeof STATUS_ICON;

/** Whether a name is a status's. */
export function is_status(name: unknown): name is Status {
  return typeof name === "string" && Object.hasOwn(STATUS_ICON, name);
}
