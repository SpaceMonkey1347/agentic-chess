import { createMoveHistory } from './history.ts'
import type { MoveRecord } from './game.ts'
import type { GameState } from './session.ts'

export interface SessionPanelActions {
    /** the player wants a new game */
    onNewGame(): void
    /** the player resigns, or aborts before their first move */
    onEndGame(): void
    /** the player offers a draw */
    onOfferDraw(): void
    /** the player answers the AI's draw offer */
    onAnswerDraw(accept: boolean): void
    /** ask the AI for its move again */
    onRegenerate(): void
    /** drop the in-flight AI move */
    onCancel(): void
    /** the player picked a ply to review */
    onReview(ply: number): void
}

export interface SessionPanel {
    /** redraw the controls for the current game state */
    renderState(state: GameState): void
    /** the connection check is running; keep the end button abortable */
    renderChecking(): void
    /** redraw the move list; `shownPly` is the ply on the board */
    renderHistory(moves: MoveRecord[], shownPly: number): void
    /** show the result, or a status note */
    renderStatus(text: string | undefined): void
    /** show or hide the AI's draw offer */
    renderDrawOffer(open: boolean): void
}

/**
 * The session tab: move list, review nav, status line, draw offer and the game
 * controls. Owns everything inside #panel-session; main only wires its actions.
 */
export function createSessionPanel(
    root: HTMLElement,
    actions: SessionPanelActions
): SessionPanel {
    const history = createMoveHistory(root, {
        showPly: (ply) => actions.onReview(ply),
    })

    const statusEl = root.querySelector<HTMLElement>('#game-status')
    const drawOfferEl = root.querySelector<HTMLElement>('#draw-offer')
    const newGameButton = root.querySelector<HTMLButtonElement>('#play-game')
    const endGameButton = root.querySelector<HTMLButtonElement>('#end-game')
    const drawButton = root.querySelector<HTMLButtonElement>('#draw')
    const regenerateButton =
        root.querySelector<HTMLButtonElement>('#regenerate-move')
    const cancelButton =
        root.querySelector<HTMLButtonElement>('#cancel-ai-move')

    newGameButton?.addEventListener('click', actions.onNewGame)
    endGameButton?.addEventListener('click', actions.onEndGame)
    drawButton?.addEventListener('click', actions.onOfferDraw)
    regenerateButton?.addEventListener('click', actions.onRegenerate)
    cancelButton?.addEventListener('click', actions.onCancel)
    root.querySelector('#accept-draw')?.addEventListener('click', () =>
        actions.onAnswerDraw(true)
    )
    root.querySelector('#decline-draw')?.addEventListener('click', () =>
        actions.onAnswerDraw(false)
    )

    /** show only the controls the current game state allows */
    const renderState = (state: GameState) => {
        const running = state.inProgress && !state.over
        // a new game only makes sense once the last one is over
        if (newGameButton) {
            newGameButton.disabled = running
            newGameButton.textContent = state.over ? 'New Game' : 'Start Game'
        }
        // resign and draw only make sense while a game is live
        if (endGameButton) {
            endGameButton.disabled = !running
            endGameButton.textContent = state.playerMoved
                ? 'Resign'
                : 'Abort Game'
        }
        if (drawButton) {
            drawButton.disabled = !running
        }
        // regenerate is offered while the AI is to move or has just moved
        if (regenerateButton) {
            regenerateButton.disabled = !state.canRegenerate
        }
        // cancel only while a request is actually in flight
        if (cancelButton) {
            cancelButton.hidden = !state.thinking
        }
    }

    const renderChecking = () => {
        if (endGameButton) {
            endGameButton.disabled = false
            endGameButton.textContent = 'Abort Game'
        }
    }

    const renderHistory = (moves: MoveRecord[], shownPly: number) => {
        history.render(moves, shownPly)
    }

    const renderStatus = (text: string | undefined) => {
        if (!statusEl) {
            return
        }
        statusEl.textContent = text ?? ''
        statusEl.hidden = !text
    }

    const renderDrawOffer = (open: boolean) => {
        if (drawOfferEl) {
            drawOfferEl.hidden = !open
        }
    }

    return {
        renderState,
        renderChecking,
        renderHistory,
        renderStatus,
        renderDrawOffer,
    }
}
