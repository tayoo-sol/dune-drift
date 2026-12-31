/**
 * GENERATED FILE - DO NOT EDIT.
 *
 * Source: packages/three-sdk/scripts/build-flat-types.ts
 * Regenerate: cd packages/three-sdk && bun run build:flat-types
 *
 * Platform-owned ambient declarations for dependency-free Remix game folders.
 */

/**
 * `remix:server` — the runtime a game's hosted server extends
 * (docs/game-servers.md). Declare the server in remix.json:
 *
 *   "server": { "entry": "server/main.ts", "kind": "session", "maxPlayers": 8, "tickRate": 20 }
 *
 * and export one class from the entry:
 *
 *   import { GameServer, type Player } from 'remix:server'
 *   export class Server extends GameServer {
 *     onJoin(player: Player) { this.send(player.id, { type: 'welcome' }) }
 *     onMessage(player: Player, message: unknown) { ... }
 *     onTick(dt: number) { this.broadcast({ type: 'state', ... }) }
 *   }
 *
 * The server runs on Remix's game servers, not in a browser: no DOM, no
 * network, no packages. It may import only other files in this game. Keep a
 * room's state on `this`: module-level variables are shared by every room of
 * the game that runs on the same machine. Hooks may be async, but a call that
 * has not finished after a few seconds fails and the room's server restarts.
 * Console output from hooks, and from the timers and promises they start,
 * reaches the creator's console; output at module scope or in a constructor
 * does not.
 *
 * This declaration is the authoring contract; the implementation is
 * apps/game-servers/src/runtime/remix-server.runtime.js, injected into every
 * server bundle. Change both together. Game folders receive a generated copy
 * (packages/three-sdk/scripts/build-flat-types.ts).
 */
declare module 'remix:server' {
  /** One player in the room, as the server sees them. */
  export interface Player {
    /** Their stable account id: the `fromUserId`/`selfId` their client sees. */
    readonly id: string
    /** Their display name. */
    readonly name: string
    /** Their avatar URL, or null. */
    readonly avatar: string | null
    /** False while their connection is down and the platform is holding their seat (about 15 s). */
    readonly connected: boolean
    /** When they took their seat (ms since epoch). */
    readonly joinedAt: number
    /** True during an `onJoin` that is a reconnect: send them the full state again. */
    readonly reconnected: boolean
  }

  export interface RoomInfo {
    /** This room's key: one session room, or one instance of a persistent world. */
    readonly id: string
    /** 'session': lives while players are in it. 'persistent': a world that keeps its state. */
    readonly kind: 'session' | 'persistent'
    readonly maxPlayers: number
    /** `onTick` calls per second (0: none). */
    readonly tickRate: number
    readonly gameId: string
  }

  export interface StartInfo {
    /**
     * - 'new': a fresh room (a session's first player, or a world's first ever start).
     * - 'wake': a persistent world waking from sleep (a player arrived, or `wakeAt` came due).
     * - 'restart': the room's server started again mid-play: the platform restarted the room, or
     *   a call of this server failed. Memory was lost, storage was not. It can happen at any
     *   moment, so keep what a match cannot lose in `storage` and read it back here.
     * - 'update': the server restarting on newer code, its storage kept: a persistent world on a
     *   newly published version, or any room of a playtest on the creator's newest build.
     */
    readonly reason: 'new' | 'wake' | 'restart' | 'update'
    /** How long the room was asleep or down, in ms (0 for 'new' and 'update'). Catch up on it. */
    readonly sleptMs: number
  }

  /** Why `onLeave` fired. */
  export type LeaveReason = 'left' | 'disconnected' | 'kicked' | 'ended'

  /** JSON-serializable data, or binary (`ArrayBuffer` / a typed array). */
  export type Message = unknown

  /** Synchronous key-value storage that belongs to this room (a world keeps it for ever). */
  export interface RoomStorage {
    get<T = unknown>(key: string): T | undefined
    put<T>(key: string, value: T): void
    delete(key: string): boolean
    list<T = unknown>(options?: {
      prefix?: string
      start?: string
      end?: string
      limit?: number
      reverse?: boolean
    }): Iterable<[string, T]>
  }

  /** This room's SQLite database: `this.sql.exec('SELECT …', ...bindings)`. */
  export interface RoomSql {
    exec<T extends Record<string, unknown> = Record<string, unknown>>(
      query: string,
      ...bindings: unknown[]
    ): Iterable<T> & { toArray(): T[]; one(): T }
  }

  export interface InterestPosition {
    x: number
    y: number
    z: number
  }
  export interface InterestQuery {
    /** Euclidean range, in the place's local units. */
    radius: number
    /** Nearest entity limit (0..256, default 32). */
    limit?: number
    /** Isolated place/channel (default 'main'); identical coordinates never mix places. */
    space?: string
    exclude?: string
  }
  /** Optional interest index for server-owned state. No networking or player authority is implied. */
  export class SpatialInterest {
    constructor(options?: { cellSize?: number; maxEntries?: number })
    readonly size: number
    set(id: string, position: InterestPosition, space?: string): void
    delete(id: string): boolean
    clear(): void
    /** Complete nearest set, stable on ties. Send removals/full snapshots when this set changes. */
    query(position: InterestPosition, options: InterestQuery): string[]
  }

  /** A state to send a viewer: whose it is, and when it was true (seconds, on that player's clock). */
  export interface PresenceUpdate<State> {
    id: string
    state: State
    time: number
  }
  /**
   * For a server that passes on what each player says of itself (a hub, a town, a lobby). It
   * holds each player's newest state and what every viewer has been sent, so a state reaches a
   * viewer once, with the time it was true, and is never re-sent on the server's own beat (a
   * viewer draws a re-sent state twice, and a steady walker stutters). It chooses nobody's
   * audience and sends nothing: give `updates` the ids a viewer should see and send what it
   * returns.
   */
  export class PresenceRelay<State = unknown> {
    constructor(options?: {
      /** An unchanged state is repeated to a viewer this often (ms, default 1000). */
      repeatMs?: number
      maxEntries?: number
    })
    readonly size: number
    /**
     * A player's newest state, with the `time` it was true on their own clock (seconds) when
     * their client sends one; without it the state is stamped on the server's clock.
     */
    set(id: string, state: State, time?: number): void
    get(id: string): State | undefined
    delete(id: string): boolean
    /** `viewer` is told of everyone afresh next time (they left the place and came back). */
    forget(viewer: string): void
    clear(): void
    /**
     * What to send `viewer` now about `ids`, the whole set they should see this beat (an
     * interest query, plus their party): the states that are news to them, and any unchanged
     * for `repeatMs`. Never includes the viewer. Call it at the pace you send, per viewer.
     */
    updates(viewer: string, ids: Iterable<string>): PresenceUpdate<State>[]
  }

  export abstract class GameServer {
    /** Everyone in the room, by id — connected, or dropped and inside the reconnect grace. */
    readonly players: ReadonlyMap<string, Player>
    readonly room: RoomInfo
    /**
     * Persist what must survive the room restarting or sleeping. A session room's storage lasts
     * until the room ends; a persistent world's for ever.
     */
    readonly storage: RoomStorage
    readonly sql: RoomSql

    /** Send to every player (`except` skips some). JSON is encoded once; binary goes as-is. */
    broadcast(message: Message, options?: { except?: string | string[] }): void
    /** Send to one player or several. */
    send(to: string | string[], message: Message): void
    /**
     * Disconnect a player now; their client's room ends with reason 'kicked'.
     * Not a ban: they may come back (an invite, joining a friend), which is a
     * new `onJoin`. To keep someone out, store their id and kick them there.
     */
    kick(playerId: string, reason?: string): void
    /**
     * End the room. A session room closes for everyone and forgets its state;
     * a persistent world disconnects everyone and keeps its state.
     */
    end(reason?: string): void
    /**
     * Persistent worlds only: wake at `time` (ms since epoch) even if nobody is
     * here, to run `onWake`. At most once a minute; `null` cancels.
     */
    wakeAt(time: number | null): void

    /** The room started (or restarted, or woke, or updated). Rebuild in-memory state here. */
    onStart?(info: StartInfo): void | Promise<void>
    /** A player connected — also after a reconnect (`player.reconnected`). Make it idempotent. */
    onJoin?(player: Player): void | Promise<void>
    /** A player is gone: left, dropped past the grace, kicked, or the room ended. */
    onLeave?(player: Player, reason: LeaveReason): void | Promise<void>
    /** A message from a player's `room.send(...)`: parsed JSON, or an `ArrayBuffer`. */
    onMessage?(player: Player, message: Message): void | Promise<void>
    /** Called `tickRate` times a second while the room runs; `dt` is in SECONDS. */
    onTick?(dt: number): void | Promise<void>
    /** Persistent worlds: the time asked for with `wakeAt` came. */
    onWake?(): void | Promise<void>
  }
}
