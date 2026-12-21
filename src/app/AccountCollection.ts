// Saves for a signed-in visitor: the account's first board, held in memory
// so the save button stays synchronous. A toggle applies at once and is
// undone if the server refuses it.

import { callApi } from "../lib/callApi.ts";
import type { CollectionStore } from "./CollectionStore";

type ItemRef = { source?: string; id: string | number };
export type SaveRejection = "full" | "failed";

interface Board {
  id: number;
  name: string;
  itemIds: string[];
}

async function boardsPost(action: string, body: unknown): Promise<Response> {
  return callApi(`/api/boards?action=${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export class AccountCollection {
  private ids: string[];

  constructor(
    private boardId: number,
    itemIds: string[],
    private onRejected: (why: SaveRejection) => void = () => {},
  ) {
    this.ids = itemIds.slice();
  }

  keyFor(item: ItemRef): string {
    return `${item.source}:${item.id}`;
  }

  getAll(): string[] {
    return this.ids.slice();
  }

  isCollected(item: ItemRef): boolean {
    return this.ids.indexOf(this.keyFor(item)) !== -1;
  }

  count(): number {
    return this.ids.length;
  }

  toggle(item: ItemRef): boolean {
    const key = this.keyFor(item);
    const idx = this.ids.indexOf(key);
    const adding = idx === -1;
    if (adding) this.ids.push(key);
    else this.ids.splice(idx, 1);
    boardsPost(adding ? "add" : "remove", {
      boardId: this.boardId,
      itemId: key,
    })
      .then((res) => {
        if (!res.ok)
          this.undo(key, adding, res.status === 409 ? "full" : "failed");
      })
      .catch(() => this.undo(key, adding, "failed"));
    return adding;
  }

  private undo(key: string, added: boolean, why: SaveRejection): void {
    const idx = this.ids.indexOf(key);
    if (added && idx !== -1) this.ids.splice(idx, 1);
    if (!added && idx === -1) this.ids.push(key);
    this.onRejected(why);
  }
}

async function firstBoard(): Promise<Board | null> {
  const res = await fetch("/api/boards?action=list");
  if (!res.ok) return null;
  const data = (await res.json()) as { boards?: Board[] };
  return data.boards?.[0] ?? null;
}

// Browser saves move to the account once, and are cleared only after the
// server confirms them; whatever it could not take stays in the browser.
async function importLocalSaves(local: CollectionStore): Promise<void> {
  await local.migrate();
  const itemIds = local.getAll();
  if (!itemIds.length) return;
  const res = await boardsPost("import", { itemIds });
  if (!res.ok) return;
  const { skipped } = (await res.json()) as { skipped?: string[] };
  local.replaceAll(Array.isArray(skipped) ? skipped : itemIds);
}

export async function signInSaves(
  local: CollectionStore,
  onRejected?: (why: SaveRejection) => void,
): Promise<AccountCollection | null> {
  try {
    await importLocalSaves(local);
    const board = await firstBoard();
    return board
      ? new AccountCollection(board.id, board.itemIds, onRejected)
      : null;
  } catch (_e) {
    return null;
  }
}
