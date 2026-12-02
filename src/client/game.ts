import { Chess, validateFen } from 'chess.js'

import type { Key } from '@lichess-org/chessground/types'

/** the side a player sits on */
export type Side = 'white' | 'black'

/** the other side */
export const opposite = (side: Side): Side =>
    side === 'white' ? 'black' : 'white'

/** the promotion choices, using the role letters chess.js reports */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

export interface MoveRecord {
    san: string
    from: Key
    to: Key
    color: 'white' | 'black'
    promotion?: PromotionPiece
    /** the position after the move — enough to show any past ply */
    after: string
}

/** a position from the game's past, enough to put back on the board */
export interface PositionSnapshot {
    fen: string
    turn: 'w' | 'b'
    lastMove?: [Key, Key]
    check: boolean
}

/** The game: rules, move list and outcome. Knows nothing about rendering. */
export interface Game {
    /** the underlying chess.js game, for move sources and prompt templates */
    chess(): Chess
    turn(): 'w' | 'b'
    fen(): string
    /** every move played so far, in order */
    moves(): MoveRecord[]
    /** the position after `ply` moves have been played; 0 is the start */
    positionAt(ply: number): PositionSnapshot
    /** play a move; false when it is not legal */
    play(from: Key, to: Key, promotion?: PromotionPiece): boolean
    /** play a move given in standard algebraic notation; false when illegal */
    playSan(san: string): boolean
    /** take back the last move; false when there is nothing to take back */
    undo(): boolean
    /** the promotion choices for this move, empty when it is not a promotion */
    promotionPieces(from: Key, to: Key): PromotionPiece[]
    /** the legal destinations, in the shape chessground wants them */
    legalDests(): Map<Key, Key[]>
    lastMove(): [Key, Key] | undefined
    isCheck(): boolean
    isOver(): boolean
    /** the result, once the game is over */
    result(): string | undefined
    /** record an ending that did not happen on the board (resign, agreed draw) */
    conclude(text: string): void
    reset(): void
    /** start game and load postion, return error string if fen is invalid */
    start(fen: string | undefined): void | string
}

export function createGame(): Game {
    const game = new Chess()
    const startingPosition = game.fen()

    /** set when the game ended off the board, so result() can report it */
    let endedBy: string | undefined

    const isOver = () => game.isGameOver() || endedBy !== undefined

    const result = (): string | undefined => {
        if (endedBy) {
            return endedBy
        }
        const winner = game.turn() === 'w' ? 'Black' : 'White'
        if (game.isCheckmate()) {
            return `${winner} wins by checkmate`
        }
        if (game.isStalemate()) {
            return 'Draw by stalemate'
        }
        if (game.isInsufficientMaterial()) {
            return 'Insufficient material'
        }
        if (game.isThreefoldRepetition()) {
            return 'Draw by repetition'
        }
        if (game.isDrawByFiftyMoves()) {
            return 'Draw by 50 move rule'
        }
        if (game.isDraw()) {
            return 'Draw'
        }
        return undefined
    }

    const legalDests = (): Map<Key, Key[]> => {
        const dests = new Map<Key, Key[]>()
        for (const { from, to } of game.moves({ verbose: true })) {
            const fromDests = dests.get(from)
            if (fromDests) {
                fromDests.push(to)
            } else {
                dests.set(from, [to])
            }
        }
        return dests
    }

    const lastMove = (): [Key, Key] | undefined => {
        const last = game.history({ verbose: true }).at(-1)
        return last ? [last.from, last.to] : undefined
    }

    const promotionPieces = (from: Key, to: Key): PromotionPiece[] =>
        game
            .moves({ verbose: true })
            .filter(
                (move) => move.from === from && move.to === to && move.promotion
            )
            .map((move) => move.promotion as PromotionPiece)

    const play = (from: Key, to: Key, promotion?: PromotionPiece): boolean => {
        try {
            game.move(promotion ? { from, to, promotion } : { from, to })
            return true
        } catch {
            return false
        }
    }

    const playSan = (san: string): boolean => {
        try {
            game.move(san)
            return true
        } catch {
            return false
        }
    }

    const undo = (): boolean => game.undo() !== null

    const positionAt = (ply: number): PositionSnapshot => {
        const history = game.history({ verbose: true })
        const move = history[Math.max(0, Math.min(ply, history.length)) - 1]
        if (!move) {
            // chess.js keeps no entry for the start position
            return { fen: startingPosition, turn: 'w', check: false }
        }
        const board = new Chess(move.after)
        return {
            fen: move.after,
            turn: board.turn(),
            lastMove: [move.from, move.to],
            check: board.isCheck(),
        }
    }

    const moves = (): MoveRecord[] =>
        game.history({ verbose: true }).map((move) => ({
            san: move.san,
            from: move.from,
            to: move.to,
            color: move.color === 'w' ? 'white' : 'black',
            promotion: (move.promotion as PromotionPiece) || undefined,
            after: move.after,
        }))

    return {
        chess: () => game,
        turn: () => game.turn(),
        fen: () => game.fen(),
        moves,
        positionAt,
        play,
        playSan,
        undo,
        promotionPieces,
        legalDests,
        lastMove,
        isCheck: () => game.isCheck(),
        isOver,
        result,
        conclude: (text: string) => {
            endedBy = text
        },
        reset: () => {
            endedBy = undefined
            game.reset()
        },
        start: (fen: string) => {
            endedBy = undefined
            console.log(fen)
            if (!fen) {
                game.reset()
                return
            }
            const result = validateFen(fen)
            if (result.ok) {
                game.load(fen)
            } else {
                return result.error
            }
        },
    }
}

/** a turn's move, plus the actions the AI may want to take with it */
export interface TurnDecision {
    move: string | null
    /** the AI offers the player a draw */
    offerDraw?: boolean
    /** the AI resigns instead of moving */
    resign?: boolean
}

/** the answer to a draw offer, with the move the AI plays if it declines */
export interface DrawDecision {
    move: string | null
    accept: boolean
}

/**
 * Supplies a move for the AI side, as SAN. The endpoint-backed player will
 * implement this same interface, so the game loop won't have to change.
 */
export interface MoveSource {
    pickMove(game: Chess, signal?: AbortSignal): Promise<string | null>
    takeTurn(game: Chess, signal?: AbortSignal): Promise<string | null>
    /** the move and the actions that go with it; falls back to pickMove */
    turn?(game: Chess, signal?: AbortSignal): Promise<TurnDecision>
    /** the answer to a draw offer; absent when the source has no opinion */
    respondToDraw?(
        game: Chess,
        aiSide: Side,
        signal?: AbortSignal
    ): Promise<DrawDecision | null>
}

/** Placeholder player: plays a random legal move. */
export const randomBot: MoveSource = {
    async pickMove(game: Chess): Promise<string | null> {
        const moves = game.moves()
        if (moves.length === 0) {
            return null
        }
        return moves[Math.floor(Math.random() * moves.length)] ?? null
    },
    async takeTurn(game: Chess): Promise<string | null> {
        return this.pickMove(game)
    },
}

/**
 * A MoveSource that defers to whichever source `choose` returns. The choice is
 * made per call, so it can change between moves; absent optional methods fall
 * back the same way the game loop would.
 */
export function switchableBot(choose: () => MoveSource): MoveSource {
    return {
        pickMove: (game, signal) => choose().pickMove(game, signal),
        takeTurn: (game, signal) => choose().takeTurn(game, signal),
        turn: async (game, signal) => {
            const source = choose()
            return source.turn
                ? source.turn(game, signal)
                : { move: await source.pickMove(game, signal) }
        },
        respondToDraw: async (game, aiSide, signal) => {
            const source = choose()
            return source.respondToDraw
                ? source.respondToDraw(game, aiSide, signal)
                : null
        },
    }
}
